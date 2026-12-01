import React, { useState, useEffect, useContext, useMemo } from "react";
import { Tabs as TabsPrimitive, Select as SelectPrimitive } from "radix-ui"; // TODO: remove and use separation
import { HighlightedCode } from "codehike/code";

import { CodeCopy } from "../CodeCopy";
import * as cn from "./CodeTabs.styles"; // TODO: style by highlighted?
import { SyntaxHighlightedCode } from "../CodeTheme/CodeTheme";
import { useCodeSampleAnalytics } from "../CodeSample/CodeSampleAnalytics";
import { useUXEvents } from "../../uxsdk";
import { CodeContext } from "../CodeSample/CodeSample";
import { languageGroupTab, languageGroupTabs, useSdkLanguageStore } from "../sdkLanguage";
import { Icon, IconProvider } from "../../writer/Icon/Icon";
import {
  CODE_LANG_ICONS,
  CODE_LANG_LABELS,
  resolveCodeLangName,
} from "../langIconSet";

export interface CodeTabsProps {
  description: string;
  highlighted: SyntaxHighlightedCode[];
  className?: string;
  controlByMeta?: boolean; // TODO: BETTER IN THE FUTURE
}

export function withCodeTabs(PreComponent) {
  return function CodeTabs(props: CodeTabsProps) {
    const isSingle = props?.highlighted?.length === 1 && !props.description;
    const defaultValue =
      props.highlighted[0]?.meta || props.highlighted[0]?.lang;
    const {markdownFormat, activeLang, onLangChange} = useContext(CodeContext);

    // CONTROLLED mode: Atlas feeds a page-shared language + setter so every code
    // sample stays on the same language (switching one switches all). Falls back
    // to this sample's default when it doesn't have that language. Otherwise the
    // tab state is local (uncontrolled — the standalone-component behaviour).
    const controlled = activeLang != null && !!onLangChange;
    const [localTab, setLocalTab] = useState(defaultValue);
    const hasLang = (v?: string) =>
      !!v && props.highlighted.some((h) => (h.meta || h.lang) === v);

    // SHARED mode (uncontrolled LANGUAGE groups only): a sample whose tabs are
    // different languages — a markdown `:::code-group` of Python / Go / …, the
    // raw-HTTP shell / javascript / … row — follows the page-wide language (the
    // key the Atlas SDK switcher persists, seeded from `?lang=`), and picking a
    // tab there stores it for the rest of the site. A group without the stored
    // language keeps its local tab; a `npm | pnpm | yarn` group (all shell) is
    // never shared. Server: null → the first tab, like before.
    const languageGroup = useMemo(
      () => (controlled ? null : languageGroupTabs(props.highlighted)),
      [controlled, props.highlighted],
    );
    const [sharedLang, setSharedLang] = useSdkLanguageStore();
    const sharedTab = languageGroup ? languageGroupTab(languageGroup, sharedLang) : undefined;
    const activeTab = controlled
      ? (hasLang(activeLang) ? (activeLang as string) : defaultValue)
      : (sharedTab ?? localTab);

    const codeSampleAnalytics = useCodeSampleAnalytics();
    const ux = useUXEvents();

    // Reset the local tab when highlighted changes (uncontrolled only).
    useEffect(() => {
      if (!controlled) setLocalTab(defaultValue);
    }, [defaultValue, controlled]);

    useEffect(() => {
      codeSampleAnalytics.setActiveTab(activeTab);
    }, []);

    function changeTab(value: string) {
      if (controlled) onLangChange?.(value);
      else {
        setLocalTab(value);
        const shared = languageGroup?.get(value);
        if (shared) setSharedLang(shared);
      }
      codeSampleAnalytics.setActiveTab(value);
      ux.docs.code.tab_change({ tab: value });
    }

    if (props?.highlighted?.length === 0) {
      return null;
    }

    let ContentRoot = TabsPrimitive.Content
    if (markdownFormat) { // TODO: BETTER IN THE FUTURE
        ContentRoot = React.Fragment
    }
    
    return (
      <xyd-codetabs className={`${cn.CodeTabsHost} ${props.className || ""}`}>
        <TabsPrimitive.Root
          part="root"
          data-single={String(isSingle)}
          data-nodescription={!props.description ? "true" : undefined}
          className={`${cn.CodeTabsRoot}`}
          style={props.highlighted[0]?.style}
          value={activeTab}
          onValueChange={changeTab}
        >
          <$LanguageTabSwitcher
            description={props.description}
            highlighted={props.highlighted}
            value={activeTab}
            onValueChange={changeTab}
          />

          {props.highlighted?.map((codeblock, i) => (
            <ContentRoot
              value={codeblock.meta || codeblock.lang}
              key={i}
            >
              <PreComponent
                style={codeblock?.style || codeblock?.style}
                codeblock={codeblock}
              />
            </ContentRoot>
          ))}
        </TabsPrimitive.Root>
      </xyd-codetabs>
    );
  };
}

interface LanguageTabSwitcherProps {
  description: string;
  highlighted: HighlightedCode[];
  value?: string;
  onValueChange?: (value: string) => void;
}

function $LanguageTabSwitcher(props: LanguageTabSwitcherProps) {
  const { renderLanguage, languageSwitcher, languageIcons, codeActions, codeControls, languagesMin } =
    useContext(CodeContext);
  const isSingle = props?.highlighted?.length === 1 && !props.description;

  const highlighted = props.highlighted.filter(
    (item, index, self) =>
      index ===
      self.findIndex((t) => (t.meta || t.lang) === (item.meta || item.lang))
  );
  // Below its minimum the switcher is hidden; the active (first) code shows.
  const belowMin = typeof languagesMin === "number" && highlighted.length < languagesMin;

  // The label for a language tab/option. Precedence: a consumer `renderLanguage`
  // override → xyd's built-in language icon (when `languageIcons` is on and the
  // language is known) → the raw language name. `withName` adds the pretty name
  // beside the icon (used in the dropdown; tabs stay icon-only).
  const label = (
    lang: string,
    meta?: string,
    withName = false,
  ): React.ReactNode => {
    if (renderLanguage) return renderLanguage(lang, meta);
    if (languageIcons) {
      const canonical = resolveCodeLangName(lang) ?? resolveCodeLangName(meta);
      if (canonical)
        return (
          <$CodeLangIcon
            name={canonical}
            title={meta || lang}
            withName={withName}
          />
        );
    }
    return meta || lang;
  };

  // A dropdown to pick the language (opt-in) instead of the tab row — only
  // when there's more than one language to choose from.
  const asDropdown =
    languageSwitcher === "dropdown" && !isSingle && highlighted.length > 1;

  return (
    <xyd-codetabs-languages
      data-single={String(isSingle)}
      data-dropdown={asDropdown || codeControls ? "true" : undefined}
      className={`
        ${cn.CodeTabsLanguagesHost}
    `}
    >
      {props.description && (
        <div part="description">
          <div part="description-item">{props.description}</div>
        </div>
      )}

      {codeControls ? <div part="code-controls">{codeControls}</div> : null}

      {belowMin ? null : asDropdown ? (
        <$LanguageDropdown
          highlighted={highlighted}
          value={props.value}
          onValueChange={props.onValueChange}
          label={(lang, meta) => label(lang, meta, true)}
        />
      ) : (
        <TabsPrimitive.List part="languages-list">
          {highlighted?.map(({ meta, lang }, i) => {
            if (isSingle) {
              return null;
            }
            return (
              <TabsPrimitive.Trigger
                part="language-trigger"
                value={meta || lang}
                key={i}
              >
                {label(lang, meta)}
              </TabsPrimitive.Trigger>
            );
          })}
        </TabsPrimitive.List>
      )}

      <div part="copy">
        {highlighted?.map((codeblock, i) => (
          <TabsPrimitive.Content
            value={codeblock.meta || codeblock.lang}
            asChild
            key={i}
          >
            <CodeCopy text={codeblock.value} />
          </TabsPrimitive.Content>
        ))}
        {/* Extra toolbar action(s) after copy — e.g. Atlas's run-request play. */}
        {codeActions}
      </div>
    </xyd-codetabs-languages>
  );
}

interface LanguageDropdownProps {
  highlighted: HighlightedCode[];
  value?: string;
  onValueChange?: (value: string) => void;
  label: (lang: string, meta?: string) => React.ReactNode;
}

// The language switcher rendered as a dropdown. Drives the same active value as
// the tab row (the enclosing Tabs.Root is controlled), so the code panes swap
// exactly as they do for tabs — analytics included (via `onValueChange`).
function $LanguageDropdown(props: LanguageDropdownProps) {
  const current =
    props.highlighted.find((h) => (h.meta || h.lang) === props.value) ||
    props.highlighted[0];

  return (
    <SelectPrimitive.Root value={props.value} onValueChange={props.onValueChange}>
      <SelectPrimitive.Trigger part="language-select-trigger" aria-label="Select language">
        <span part="language-select-value">
          {props.label(current.lang, current.meta)}
        </span>
        <SelectPrimitive.Icon part="language-select-arrow">
          <$ChevronsUpDown />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          part="language-select-content"
          className={cn.LanguageSelectContent}
          position="popper"
          sideOffset={4}
          align="end"
        >
          <SelectPrimitive.Viewport>
            {props.highlighted.map(({ meta, lang }, i) => (
              <SelectPrimitive.Item
                part="language-select-item"
                className={cn.LanguageSelectItem}
                value={meta || lang}
                key={i}
              >
                <SelectPrimitive.ItemText>
                  {props.label(lang, meta)}
                </SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

export interface CodeSelectOption {
  value: string;
  label: React.ReactNode;
}

export interface CodeSelectProps {
  value: string;
  options: CodeSelectOption[];
  onValueChange: (value: string) => void;
  /** The trigger's accessible name, e.g. "Response status". */
  label: string;
}

/**
 * A dropdown for a code toolbar's `codeControls` (e.g. Atlas's response status),
 * drawn like the language dropdown.
 */
export function CodeSelect(props: CodeSelectProps) {
  const current = props.options.find((o) => o.value === props.value) || props.options[0];

  return (
    <SelectPrimitive.Root value={props.value} onValueChange={props.onValueChange}>
      <SelectPrimitive.Trigger part="code-select-trigger" aria-label={props.label}>
        <span part="code-select-value">{current?.label}</span>
        <SelectPrimitive.Icon part="code-select-arrow">
          <$ChevronsUpDown />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          part="code-select-content"
          className={cn.LanguageSelectContent}
          position="popper"
          sideOffset={4}
          align="start"
        >
          <SelectPrimitive.Viewport>
            {props.options.map((option) => (
              <SelectPrimitive.Item
                part="code-select-item"
                className={cn.LanguageSelectItem}
                value={option.value}
                key={option.value}
              >
                <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

function $ChevronsUpDown() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m7 15 5 5 5-5" />
      <path d="m7 9 5-5 5 5" />
    </svg>
  );
}

// A programming-language icon from xyd's built-in code-language set, drawn via
// xyd's own <Icon> component — the icons live entirely inside the xyd ecosystem
// (no external icon dependency). Brand-coloured; `withName` adds the pretty
// display name beside the icon (the raw id stays as a tooltip).
function $CodeLangIcon({
  name,
  title,
  withName,
}: {
  name: string;
  title?: string;
  withName?: boolean;
}) {
  const entry = CODE_LANG_ICONS[name];
  return (
    <IconProvider value={{ iconSet: CODE_LANG_ICONS }}>
      <span
        part="language-icon"
        className={cn.LangIcon}
        title={title}
        aria-label={title}
      >
        <Icon name={name} size={14} color={entry?.color} />
        {withName && (
          <span part="language-name">{CODE_LANG_LABELS[name] ?? title ?? name}</span>
        )}
      </span>
    </IconProvider>
  );
}
