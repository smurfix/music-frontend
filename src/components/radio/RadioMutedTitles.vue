<template>
  <section class="px-7 pt-5 pb-2 max-[769px]:px-4 max-[769px]:pt-4">
    <DetailSectionTitle :title="$t('radio_muted_titles.heading')" />
    <p
      class="mt-1.5 mb-2 text-sm text-[color:rgba(var(--v-theme-on-surface),0.7)]"
    >
      {{ $t("radio_muted_titles.description") }}
    </p>
    <StringListField
      :label="$t('radio_muted_titles.label')"
      :value="titles"
      :disabled="!loaded"
      @update:value="save"
      @clear="save([])"
    />
  </section>
</template>

<script setup lang="ts">
import DetailSectionTitle from "@/components/details/DetailSectionTitle.vue";
import { api } from "@/plugins/api";
import type { ConfigValueType, Radio } from "@/plugins/api/interfaces";
import { $t } from "@/plugins/i18n";
import StringListField from "@/views/settings/fields/StringListField.vue";
import { ref, watch } from "vue";
import { toast } from "vue-sonner";

/**
 * The stream titles that silence a radio station while it sends them, such as
 * the "Unknown" a station names its news and ads with.
 */
const props = defineProps<{
  item: Radio;
}>();

const titles = ref<string[]>([]);
const loaded = ref(false);

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : String(err);

const load = async () => {
  const { item_id, provider } = props.item;
  loaded.value = false;
  titles.value = [];
  try {
    const stored = await api.getRadioMutedTitles(item_id, provider);
    // the page may have moved on to another station meanwhile
    if (item_id !== props.item.item_id || provider !== props.item.provider)
      return;
    titles.value = stored;
    loaded.value = true;
  } catch (err) {
    toast.error($t("radio_muted_titles.load_failed", [errorMessage(err)]));
  }
};

const save = async (value: ConfigValueType) => {
  const wanted = Array.isArray(value) ? value.map(String) : [];
  const previous = titles.value;
  titles.value = wanted;
  try {
    titles.value = await api.setRadioMutedTitles(
      props.item.item_id,
      props.item.provider,
      wanted,
    );
    toast.success($t("radio_muted_titles.saved"));
  } catch (err) {
    titles.value = previous;
    toast.error($t("radio_muted_titles.save_failed", [errorMessage(err)]));
  }
};

watch(() => [props.item.item_id, props.item.provider], load, {
  immediate: true,
});
</script>
