import { App,
         Plugin,
         PluginSettingTab                   } from "obsidian";
import type { SettingDefinitionItem         } from "obsidian";
import type { PluginWithSettings            } from "ts-obsidian-plugin";

import type { PluginSettingsRenderContext,
              PluginSettingsSubTabRegistry,
              PluginSettingsSubTabIdMap,
              PluginSettingsSubTabId        } from "./types";

/**
 * Throws a descriptive error if a required value is missing.
 *
 * @param value The value to check.
 * @param name The name of the parameter, used in the message.
 * @throws Error if the value is `null` or `undefined`.
 */
function assertValue(value: unknown, name: string): void {
  if (value === null || value === undefined) {
    throw new Error(`PluginSettingsTabWithSubTabs: '${name}' is missing`);
  }
}

/**
 * Abstract settings tab controller with support for strongly typed sub-tabs.
 *
 * This class implements a declarative, extensible, and type-safe mechanism
 * for rendering plugin settings using multiple sub-tabs.
 *
 * Responsibilities:
 * - Rendering the navigation UI for sub-tabs
 * - Managing the active sub-tab state
 * - Providing a stable render context to sub-tabs
 * - Orchestrating re-rendering on tab switches
 *
 * The page is described with `getSettingDefinitions()`, which needs
 * Obsidian 1.13.0 or later.
 *
 * Non-responsibilities:
 * - Rendering individual settings controls
 * - Owning sub-tab DOM elements beyond the active container
 * - Persisting settings directly (delegated to the plugin)
 *
 * @template TSettings
 * The concrete settings object type used by the plugin.
 *
 * @template TTabIds
 * The compile-time registry of valid sub-tab identifiers.
 */
export abstract class PluginSettingsTabWithSubTabs<
  TSettings extends object,
  TTabIds extends PluginSettingsSubTabIdMap
> extends PluginSettingTab {

  /**
   * Declarative registry of all available sub-tabs.
   *
   * The keys of this registry are compile-time validated sub-tab
   * identifiers, ensuring correctness and uniqueness.
   */
  protected readonly subTabs:
    PluginSettingsSubTabRegistry<TSettings, TTabIds>;

  /**
   * The currently active sub-tab identifier.
   *
   * This state is fully owned by the controller and never exposed
   * to individual sub-tabs.
   */
  protected activeSubTabId:
    PluginSettingsSubTabId<TTabIds>;

  /**
   * The element of the page, set when Obsidian renders the page.
   */
  private pageEl!: HTMLElement;

  /**
   * Protected constructor for a settings tab with multiple sub-tabs.
   *
   * This constructor initializes the navigation and active tab state.
   *
   * @template TSettings The concrete plugin settings type.
   * @template TTabIds The compile-time map of valid sub-tab identifiers.
   *
   * @param app The Obsidian application instance.
   * @param plugin The hosting plugin instance, implementing both
   *               `Plugin` and `PluginWithSettings<TSettings>`.
   * @param subTabs A declarative registry of all sub-tabs.
   * @param defaultSubTabId The sub-tab that is active when the page is opened
   *                        for the first time. Ignored if there are no sub-tabs.
   * @throws Error if the plugin or the sub-tabs are missing, or if the default
   *         sub-tab is not registered.
   */
  protected constructor(
    app: App,
    protected readonly plugin: Plugin & PluginWithSettings<TSettings>,
    subTabs: PluginSettingsSubTabRegistry<TSettings, TTabIds>,
    defaultSubTabId: PluginSettingsSubTabId<TTabIds>
  ) {
    assertValue(plugin, "plugin");
    assertValue(subTabs, "subTabs");
    if (Object.keys(subTabs).length > 0 && !Object.hasOwn(subTabs, defaultSubTabId)) {
      throw new Error(`PluginSettingsTabWithSubTabs: the default sub-tab '${String(defaultSubTabId)}' is not registered`);
    }

    super(app, plugin);

    this.subTabs = subTabs;
    this.activeSubTabId = defaultSubTabId;
  }

  /**
   * Describes the settings page for Obsidian, which renders it and offers it
   * in the search of the settings.
   *
   * The whole page is a single definition with content of its own. The search
   * finds it by the name of the plugin and by the headers of the sub-tabs.
   *
   * This method is final and must not be overridden by subclasses.
   * Customization is achieved through sub-tab registration and `onOpen()`.
   *
   * @returns The definition of the page.
   */
  override getSettingDefinitions(): SettingDefinitionItem[] {
    return [{
      name: this.plugin.manifest.name,
      aliases: Object.values<{ header: string }>(this.subTabs).map(subTab => subTab.header),
      render: (setting, group) => {
        const pageEl = setting.settingEl;

        // the page replaces the row that Obsidian prepares for a single setting
        pageEl.removeClass("setting-item");
        pageEl.addClass("plugin-settings-subtabs");
        group.addClass("plugin-settings-subtabs-group");

        this.pageEl = pageEl;
        this.onOpen();
        this.renderPage();
      },
    }];
  }

  /**
   * Called whenever the settings page is opened, before it is rendered.
   *
   * It is not called when the user changes the sub-tab. The default
   * implementation does nothing; subclasses can override it, e.g. to attach
   * style sheets to the document of `containerEl`.
   */
  protected onOpen(): void {
    /* overridden by subclasses */
  }

  /**
   * Renders the navigation and the active sub-tab into the page.
   */
  private renderPage(): void {
    this.pageEl.empty();

    const navigationEl = this.pageEl.createEl(
      "nav", { cls: "plugin-settings-subtab-nav"
    });

    const contentEl = this.pageEl.createDiv({
      cls: "plugin-settings-subtab-content",
    });

    this.renderNavigation(navigationEl);
    this.renderActiveSubTab(contentEl);
  }

  /**
   * Renders the navigation UI for all registered sub-tabs.
   *
   * @param containerEl
   * The container element used to host the navigation controls.
   * @throws Error if the container is missing.
   */
  protected renderNavigation(containerEl: HTMLElement): void {
    assertValue(containerEl, "containerEl");

    (Object.keys(this.subTabs) as Array<
      PluginSettingsSubTabId<TTabIds>
    >).forEach((tabId) => {

      const subTab = this.subTabs[tabId];

      const tabElem = containerEl.createEl( "div", { cls: "plugin-settings-subtab-nav-tab" });
            tabElem.createEl( "div", { cls: "plugin-settings-subtab-nav-tab-name", 
                                text: subTab.header });
      
      // <= plugin-settings-subtab-nav-tab-active
      if ( tabId === this.activeSubTabId ) {
           tabElem.addClass( "plugin-settings-subtab-nav-tab-active" );
      }

      tabElem.addEventListener("click", () => {
        if (this.activeSubTabId !== tabId) {
          this.activeSubTabId = tabId;
          this.renderPage();
        }
      });
    });
  }

  /**
   * Renders the currently active sub-tab; nothing if there are no sub-tabs.
   *
   * @param containerEl
   * The container element dedicated to sub-tab content.
   * @throws Error if the container is missing.
   */
  protected renderActiveSubTab(containerEl: HTMLElement): void {
    assertValue(containerEl, "containerEl");

    const subTab = this.subTabs[this.activeSubTabId];
    if (!subTab) return;

    const context: PluginSettingsRenderContext<TSettings> = {
      containerEl,
      settings: this.plugin.settings,
      saveSettings: () => this.plugin.saveSettings(),
      plugin: this.plugin,
    };

    subTab.render(context);
  }
}
