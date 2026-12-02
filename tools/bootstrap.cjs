// Electron treats ASAR as a directory; hash the physical archive through original-fs.
const nativeFs = process.versions.electron ? require('original-fs') : require('node:fs');
const fs = nativeFs.promises;
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createReadStream } = nativeFs;
const { pathToFileURL } = require('node:url');
// Dynamic import avoids a CCS Node 22.7 crash when the calling CJS module has a Unicode path.
const sessionUrl = pathToFileURL(path.join(__dirname, 'session.cjs')).href;

function applicationArchive(executable) {
    const directory = path.dirname(executable);
    return path.basename(directory) === 'MacOS'
        ? path.resolve(directory, '..', 'Resources', 'app.asar')
        : path.join(directory, 'resources', 'app.asar');
}

async function installationPaths(executable) {
    const directory = path.dirname(executable);
    const ccs = path.basename(directory) === 'MacOS' ? path.resolve(directory, '../../..') : path.dirname(directory);
    for (const relative of executable.endsWith('.exe') ? ['tools/node/node.exe'] : ['tools/node/node', 'tools/node/bin/node']) {
        const node = path.join(ccs, relative);
        try { await fs.access(node); return { archive: applicationArchive(executable), node }; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    throw new Error('The bundled CCStudio Node.js runtime could not be detected.');
}

async function findInstallation(appRoot, executable) {
    for (const seed of [appRoot, executable].filter(Boolean)) {
        let directory = path.resolve(seed);
        for (let depth = 0; depth < 6; depth++, directory = path.dirname(directory)) {
            for (const relative of ['ccstudio.exe', 'theia/ccstudio.exe', 'ccstudio', 'theia/ccstudio',
                'MacOS/Code Composer Studio', 'Contents/MacOS/Code Composer Studio',
                'Code Composer Studio.app/Contents/MacOS/Code Composer Studio']) {
                const candidate = path.join(directory, relative);
                try {
                    await fs.access(applicationArchive(candidate));
                    await fs.access(candidate);
                    return candidate;
                } catch { /* This ancestor is not a CCStudio installation. */ }
            }
        }
    }
    throw new Error('CCStudio installation could not be detected.');
}

async function verifyInstallation(executable, expected) {
    if (typeof expected !== 'string') expected = expected.appAsarSha256ByPlatform?.[`${process.platform}-${process.arch}`] ||
        (process.platform === 'win32' && expected.appAsarSha256);
    if (!expected) throw new Error('This CCStudio version has not been validated for automatic TI translations.');
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(applicationArchive(executable))) hash.update(chunk);
    if (hash.digest('hex') !== expected) throw new Error('This CCStudio version has not been validated for automatic TI translations.');
}

async function prepare(storage, config) {
    const { writeJson, ensureDirectory } = (await import(sessionUrl)).default;
    if (!config.configDir || !path.isAbsolute(config.configDir)) throw new Error('The active CCStudio configuration directory is unavailable.');
    await ensureDirectory(storage);
    if (process.platform === 'win32') await fs.copyFile(path.join(config.extensionRoot, 'tools', 'start.ps1'), path.join(storage, 'start.ps1'));
    await writeJson(path.join(storage, 'bootstrap.json'), config);
}

module.exports = { findInstallation, installationPaths, verifyInstallation, prepare };

if (require.main === module) {
    (async () => {
        const { ensureDirectory } = (await import(sessionUrl)).default;
        const { spawn } = require('node:child_process');
        const config = JSON.parse(await fs.readFile(process.argv[2], 'utf8'));
        const args = [path.join(config.extensionRoot, 'tools', 'launch.mjs'), '--ccs', config.ccs,
            '--profile', config.profile,
            '--cache-root', config.cacheRoot, '--config-dir', config.configDir];
        if (config.workspace) args.push('--workspace', config.workspace);
        const waitPid = Number(process.argv[3] || 0);
        if (waitPid > 0) args.push('--wait-pid', String(waitPid));
        await ensureDirectory(config.profile);
        const log = await fs.open(path.join(config.profile, 'last-run.log'), 'a');
        const env = { ...process.env };
        delete env.THEIA_PARENT_PID;
        delete env.ELECTRON_RUN_AS_NODE;
        const child = spawn(config.node, args, { detached: true, windowsHide: true,
            stdio: ['ignore', log.fd, log.fd], env });
        await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
        child.unref();
        await log.close();
    })().catch(error => { console.error(error); process.exitCode = 1; });
}
