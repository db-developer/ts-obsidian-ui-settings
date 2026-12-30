[BOTTOM](#100---2026-01-11) [LICENSE](LICENSE) [ROADMAP](ROADMAP.md) [README](README.md)

# Changelog

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added

- No additions yet

### Changed

- README: the badge shows Obsidian 1.14.4, the version the library is developed with (#7).

### Fixed

- No fixes yet

## [2.0.1] - 2026-12-30

- No functional changes.

### Added

- The README shows the lowest supported version of Obsidian as a badge (#5).

## [2.0.0] - 2026-12-30

- Breaking change: Obsidian 1.13.0 or later is required.
- Breaking change: `PluginSettingsTabWithSubTabs` no longer has a method
  `display()` of its own. A plugin that overrides it overrides `onOpen()`
  instead (see README, "Upgrade from 1.x").
- Existing sub-tabs work without changes.

### Added

- `onOpen()` is called whenever the settings page is opened (#2).
- The CSS classes `plugin-settings-subtabs` for the page and
  `plugin-settings-subtabs-group` for the group around it (#2).
- The search in the settings of Obsidian finds the page by the headers of its
  sub-tabs (#2).

### Changed

- The settings page is built from `getSettingDefinitions()`, because Obsidian
  has deprecated `display()` (#2).
- The constructor throws a descriptive error if the plugin or the sub-tabs are
  missing, or if the default sub-tab is not registered (#2).
- A page without sub-tabs stays empty; so far, it failed (#2).

### Fixed

- Type error in `PluginSettingsSubTabRegistry`: its settings have to be an object,
  as in all other types.

## [1.1.1] - 2026-01-15

- fixed PluginSettingsRenderContext


## [1.0.0] - 2026-01-11

- Initial version

### Features

- Type-safe, extensible framework for Obsidian plugin settings
- Support for multiple sub-tabs with compile-time enforced unique IDs
- Declarative sub-tab registry for centralized management
- Decoupled `PluginSettingsRenderContext` for isolated rendering
- Automatic navigation and active-tab state handling
- Seamless integration with `ts-obsidian-plugin` settings management
- Designed for TypeScript and Rollup bundling in Obsidian plugins
- SubTabs do not manage DOM ownership beyond their render call
- Settings persistence handled via `plugin.saveSettings()`
- No global state or side effects introduced by the framework

[TOP](#changelog) [LICENSE](LICENSE) [ROADMAP](ROADMAP.md) [README](README.md)
