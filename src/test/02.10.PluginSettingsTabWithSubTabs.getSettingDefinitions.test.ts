// imports
import   path                               from "path";
import { fileURLToPath                    } from "url";
import { PluginSettingsTabWithSubTabs     } from "../lib/PluginSettingsTabWithSubTabs";
import type { PluginSettingsSubTab,
              PluginSettingsRenderContext } from "../lib/types";

// The methods Obsidian adds to every element, as far as the class uses them.
const DOMMETHODS = {
  createEl(this: HTMLElement, tag: string, options: { cls?: string; text?: string } = {}): HTMLElement {
    const element = this.appendChild(document.createElement(tag));
    element.className = options.cls ?? "";
    element.textContent = options.text ?? "";
    return element;
  },
  createDiv(this: any, options: object = {}): HTMLElement { return this.createEl("div", options); },
  empty(this: HTMLElement): void { this.replaceChildren(); },
  addClass(this: HTMLElement, name: string): void { this.classList.add(name); },
  removeClass(this: HTMLElement, name: string): void { this.classList.remove(name); }
};

type Settings = { value: string };
type SubTabs  = Record<string, PluginSettingsSubTab<Settings>>;

// a sub-tab that shows its name
class TestSubTab implements PluginSettingsSubTab<Settings> {
  constructor(public header: string) {}
  render(context: PluginSettingsRenderContext<Settings>): void {
    context.containerEl.createEl("p", { text: `content of ${this.header}` });
  }
}

class TestTab extends PluginSettingsTabWithSubTabs<Settings, any> {
  opened = 0;

  constructor(subTabs: SubTabs, defaultSubTabId: string) {
    super({} as any, { manifest: { name: "My plugin" }, settings: { value: "a" }, saveSettings: vi.fn() } as any, subTabs as any, defaultSubTabId as never);
  }

  protected override onOpen(): void { this.opened++; }
}

/**
 * Renders the page like Obsidian: a row for the definition, inside a group.
 */
function open(tab: PluginSettingsTabWithSubTabs<any, any>) {
  const group     = { addClass: vi.fn() };
  const settingEl = document.createElement("div");
  settingEl.className = "setting-item";
  settingEl.createEl("div", { cls: "setting-item-info" });

  const [ definition ] = tab.getSettingDefinitions() as any[];
  definition.render({ settingEl }, group);
  return { group, settingEl };
}

const headers = (page: HTMLElement) => Array.from(page.querySelectorAll(".plugin-settings-subtab-nav-tab-name"), e => e.textContent);
const active  = (page: HTMLElement) => Array.from(page.querySelectorAll(".plugin-settings-subtab-nav-tab-active"), e => e.textContent);
const content = (page: HTMLElement) => page.querySelector(".plugin-settings-subtab-content")?.textContent;
const click   = (page: HTMLElement, index: number) => page.querySelectorAll<HTMLElement>(".plugin-settings-subtab-nav-tab")[index].click();

describe(
  `Running ${(fileURLToPath(import.meta.url).split(path.sep).join("/").split("/test/")[1] ||
    fileURLToPath(import.meta.url))}`,
  () => {
    beforeAll(() => { Object.assign(HTMLElement.prototype, DOMMETHODS); });
    afterAll(() => { Object.keys(DOMMETHODS).forEach(name => { delete (HTMLElement.prototype as any)[name]; }); });

    describe("Testing PluginSettingsTabWithSubTabs::getSettingDefinitions", () => {
      const two = (): SubTabs => ({ tab1: new TestSubTab("One"), tab2: new TestSubTab("Two") });

      test("describes the page with one definition that the search finds by the headers", () => {
        const definitions = new TestTab(two(), "tab1").getSettingDefinitions();

        expect(definitions).toHaveLength(1);
        expect(definitions[0]).toMatchObject({ name: "My plugin", aliases: ["One", "Two"] });
      });

      test("does not override the deprecated display()", () => {
        expect(Object.hasOwn(PluginSettingsTabWithSubTabs.prototype, "display")).toBe(false);
      });

      test("renders the navigation and the default sub-tab instead of the row of Obsidian", () => {
        const { group, settingEl } = open(new TestTab(two(), "tab1"));

        expect(headers(settingEl)).toEqual(["One", "Two"]);
        expect(active(settingEl)).toEqual(["One"]);
        expect(content(settingEl)).toBe("content of One");
        expect(settingEl.className).toBe("plugin-settings-subtabs");
        expect(settingEl.querySelector(".setting-item-info")).toBeNull();
        expect(group.addClass).toHaveBeenCalledWith("plugin-settings-subtabs-group");
      });

      test("switches the sub-tab on a click", () => {
        const { settingEl } = open(new TestTab(two(), "tab1"));
        click(settingEl, 1);

        expect(active(settingEl)).toEqual(["Two"]);
        expect(content(settingEl)).toBe("content of Two");
        expect(settingEl.children).toHaveLength(2);
      });

      test("keeps the selected sub-tab when the page is opened again", () => {
        const tab = new TestTab(two(), "tab1");
        click(open(tab).settingEl, 1);

        expect(content(open(tab).settingEl)).toBe("content of Two");
      });

      test("renders a page with one sub-tab", () => {
        const { settingEl } = open(new TestTab({ only: new TestSubTab("Only") }, "only"));

        expect(headers(settingEl)).toEqual(["Only"]);
        expect(content(settingEl)).toBe("content of Only");
      });

      test("renders an empty page without sub-tabs", () => {
        const { settingEl } = open(new TestTab({}, "none"));

        expect(headers(settingEl)).toEqual([]);
        expect(content(settingEl)).toBe("");
      });
    });

    describe("Testing PluginSettingsTabWithSubTabs::onOpen", () => {
      test("is called whenever the page is opened, but not when the sub-tab changes", () => {
        const tab = new TestTab({ tab1: new TestSubTab("One"), tab2: new TestSubTab("Two") }, "tab1");
        expect(tab.opened).toBe(0);

        const { settingEl } = open(tab);
        expect(tab.opened).toBe(1);

        click(settingEl, 1);
        expect(tab.opened).toBe(1);

        open(tab);
        expect(tab.opened).toBe(2);
      });

      test("is optional", () => {
        class PlainTab extends PluginSettingsTabWithSubTabs<Settings, any> {
          constructor() { super({} as any, { manifest: { name: "My plugin" } } as any, { tab1: new TestSubTab("One") } as any, "tab1" as never); }
        }
        expect(content(open(new PlainTab()).settingEl)).toBe("content of One");
      });
    });
  }
);
