# Changelog

## 0.1.2 - 2026-11-30

- Restore the Apply and Restart setup notification to initialize the companion explicitly.
- Verify first setup by clicking the actual notification button in CCS.
- Allow up to twelve minutes for registry metadata propagation before requiring a retry.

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
