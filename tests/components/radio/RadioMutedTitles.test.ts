import RadioMutedTitles from "@/components/radio/RadioMutedTitles.vue";
import type { MusicAssistantApi } from "@/plugins/api";
import StringListField from "@/views/settings/fields/StringListField.vue";
import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { radio } from "../../fixtures/radio";

const { apiMock, toastMock } = vi.hoisted(() => ({
  apiMock: {
    getRadioMutedTitles: vi.fn<MusicAssistantApi["getRadioMutedTitles"]>(),
    setRadioMutedTitles: vi.fn<MusicAssistantApi["setRadioMutedTitles"]>(),
  },
  toastMock: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/plugins/api", () => ({ api: apiMock, default: apiMock }));
vi.mock("vue-sonner", () => ({ toast: toastMock }));

const mountTitles = async (item = radio({ item_id: "7" })) => {
  const wrapper = mount(RadioMutedTitles, { props: { item } });
  await flushPromises();
  return wrapper;
};

describe("RadioMutedTitles", () => {
  beforeEach(() => {
    apiMock.getRadioMutedTitles.mockReset();
    apiMock.setRadioMutedTitles.mockReset();
    toastMock.success.mockReset();
    toastMock.error.mockReset();
  });

  it("shows the titles muted for the station", async () => {
    apiMock.getRadioMutedTitles.mockResolvedValue(["Unknown"]);

    const wrapper = await mountTitles();

    expect(apiMock.getRadioMutedTitles).toHaveBeenCalledWith("7", "library");
    const field = wrapper.findComponent(StringListField);
    expect(field.props("value")).toEqual(["Unknown"]);
    expect(field.props("disabled")).toBe(false);
  });

  it("saves a changed list and shows what the server stored", async () => {
    apiMock.getRadioMutedTitles.mockResolvedValue(["Unknown"]);
    apiMock.setRadioMutedTitles.mockResolvedValue(["Unknown", "News"]);
    const wrapper = await mountTitles();

    wrapper
      .findComponent(StringListField)
      .vm.$emit("update:value", ["Unknown", "News "]);
    await flushPromises();

    expect(apiMock.setRadioMutedTitles).toHaveBeenCalledWith("7", "library", [
      "Unknown",
      "News ",
    ]);
    expect(wrapper.findComponent(StringListField).props("value")).toEqual([
      "Unknown",
      "News",
    ]);
    expect(toastMock.success).toHaveBeenCalledOnce();
  });

  it("clearing saves an empty list", async () => {
    apiMock.getRadioMutedTitles.mockResolvedValue(["Unknown"]);
    apiMock.setRadioMutedTitles.mockResolvedValue([]);
    const wrapper = await mountTitles();

    wrapper.findComponent(StringListField).vm.$emit("clear");
    await flushPromises();

    expect(apiMock.setRadioMutedTitles).toHaveBeenCalledWith(
      "7",
      "library",
      [],
    );
  });

  it("restores the list and reports a failed save", async () => {
    apiMock.getRadioMutedTitles.mockResolvedValue(["Unknown"]);
    apiMock.setRadioMutedTitles.mockRejectedValue(new Error("nope"));
    const wrapper = await mountTitles();

    wrapper
      .findComponent(StringListField)
      .vm.$emit("update:value", ["Unknown", "News"]);
    await flushPromises();

    expect(wrapper.findComponent(StringListField).props("value")).toEqual([
      "Unknown",
    ]);
    expect(toastMock.error).toHaveBeenCalledOnce();
  });

  it("stays disabled and reports a failed load", async () => {
    apiMock.getRadioMutedTitles.mockRejectedValue(new Error("nope"));

    const wrapper = await mountTitles();

    expect(wrapper.findComponent(StringListField).props("disabled")).toBe(true);
    expect(toastMock.error).toHaveBeenCalledOnce();
  });
});
