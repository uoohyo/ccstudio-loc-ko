# Changelog

## 0.1.3 - 2026-12-02

- Support macOS arm64 and Linux x64 companion startup with platform-specific installation hashes, bundled runtimes, profile storage, and process locks.
- Wait for bootstrap completion before shutting down CCS to preserve the detached launcher on Unix systems.
- Allow up to one minute for normal CCS shutdown and five minutes for startup on slower machines while retaining short timeouts after translation is active.
- Run runtime regression tests on Windows, macOS, and Linux, and verify upgrade and native tooltip behavior.

## 0.1.2 - 2026-12-01

- Translate delayed dialog titles, restored view captions, and contextual project commands while preserving user values and command handlers.
- Validate real CCS menus, hovers, project properties, builds, language handoff, and restart cancellation in the existing workspace.

- Use the existing CCS configuration, cache, and workspace on normal startup without creating profiles or desktop shortcuts.
- Preserve ownership when CCS survives its companion, recover interrupted acquisitions, and handle Unicode Windows paths.
- Audit conditional and joined UI strings, JSX, extension JavaScript and HTML, generated setting labels, and value-bound inputs without launching CCS.
- Add bundled Microsoft extension declaration catalogs, numbered debugger view titles, scoped empty-state messages, and XDS register headings.
- Report unresolved webview, extension-host, and data-backed text separately from verified translations.

- Wait for the CCS process to exit before releasing companion ownership or handing off to another language pack.
- Verify single-instance MCP port ownership and document TI MCP port collisions reproduced with multiple CCS instances even without the language pack.

- Add a source and metadata audit for untranslated UI candidates, with pinned installation hashes and explicit review statuses.
- Expand compiler/debugger metadata labels, target editor captions, settings descriptions, and AI setup labels while preserving input values.
- Complete the pinned VS Code and Theia Korean translation catalogs and expand TI menus, dialogs, tooltips, and view captions.
- Translate activity-bar hover text and remove inconsistent access-key suffixes from top-level menu titles.
- Apply the companion after a confirmed Display Language change and synchronize explicit enable/disable commands with the display language.
- Isolate commands, storage, and session ownership by extension identity and existing CCS configuration; hand off between different locales and reject overlapping providers.
- Preserve unsaved documents when native restart is cancelled and reject changed restart configurations.
- Restrict companion activation to supported Windows CCS hosts and document macOS/Linux verification limits.
- Verify text/attribute restoration, protected user content, language-pack coexistence, and normal relaunches.
- Restore the Apply and Restart setup notification and allow for registry metadata propagation during publishing.

## 0.1.1 - 2026-11-30

- Prepare TI translation silently on first installation and apply it through the IDE restart action.
- Preserve disabled or deferred automatic translation settings without another setup prompt.
- Wait for Open VSX metadata propagation before completing a release.

## 0.1.0 - 2026-11-30

- Reconnect automatic translation when a native CCS relaunch inherits a stale companion marker.

- Add CI package artifacts and version-tag publishing to Open VSX and GitHub Releases.
- Add the extension icon and a centered README banner with status badges and documentation links.

- Add Korean translations for VS Code-derived and Theia interface strings in CCStudio IDE 21.1.0.12__1.12.1.
- Add an optional Windows companion for TI commands, menus, and selected start-page text without modifying the CCS installation.
- Add one-time setup, automatic startup and relaunch, a desktop shortcut, and commands to disable translation or inspect its status.
- Validate translation keys, placeholders, the supported CCS installation, and restoration behavior.
- Include English and Korean search keywords, GitHub homepage and issue links, and license notices.

Build console output is not translated, and coverage does not extend to every TI dialog. See the [validation report](https://github.com/uoohyo/ccstudio-loc-ko/blob/main/docs/validation-report.md) for tested behavior and limitations.
