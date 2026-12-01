import React, { createContext, useContext, useState, useCallback, useEffect } from "react";

import {
    Definition,
    DefinitionVariant,
    Meta,
    OpenAPIReferenceContext,
    Reference,
    ReferenceCategory
} from "@xyd-js/uniform";
import { Heading, Code, Badge, Text } from "@xyd-js/components/writer";

import {
    ApiRefProperties,
    ApiRefSamples
} from "@/components/ApiRef";
import * as cn from "@/components/ApiRef/ApiRefItem/ApiRefItem.styles";
import { AtlasContext, useSdkLanguage, useSdkTypes, useVariantToggles, type VariantToggleConfig } from "@/components/Atlas/AtlasContext";
import { contentTypesShown } from "@/components/Atlas/contentTypes";

export interface ApiRefItemProps {
    reference: Reference
    kind?: "secondary"
    /** The page's actions on the title's line: the title then sits in a row
     * of its own above the columns, these at its end (wrapping under the
     * title when the row is too narrow). */
    titleActions?: React.ReactNode
}

// TODO: context with current referene?
export function ApiRefItem({
    kind,
    reference,
    titleActions,
}: ApiRefItemProps) {
    const hasExamples = reference.examples?.groups?.length || false
    const titleRow = kind !== "secondary" && !!titleActions

    let header: React.ReactNode | null = <$IntroHeader reference={reference} withoutTitle={titleRow} />
    // CLI Tool samples read as tabs even when there's a single labelled example
    // (e.g. `diagrams`); other reference types keep the default (2+ only).
    let examples: React.ReactNode | null = <ApiRefSamples
        reference={reference}
        examples={reference.examples}
        singleExampleTab={reference.category === ReferenceCategory.CLI}
    />

    if (kind === "secondary") {
        header = null
        examples = null
    }

    return <atlas-apiref-item
        data-has-examples={hasExamples ? "true" : undefined}
        className={cn.ApiRefItemHost}
    >
        {titleRow ? <div part="title-row" className={cn.ApiRefItemTitleRow}>
            <$Title title={reference.title} />
            <div part="title-actions">{titleActions}</div>
        </div> : null}
        <atlas-apiref-item-showcase className={cn.ApiRefItemGrid}>
            <div>
                {header}
                <$Definitions
                    kind={kind}
                    reference={reference}
                />
            </div>

            {examples}
        </atlas-apiref-item-showcase>
    </atlas-apiref-item>
}

/** Emphasise the called method (the last `.`-segment before the argument list) in
 * an SDK signature, e.g. `client.Widgets.`**`List`**`(ctx, query)` — so the eye
 * lands on what's being called, not the receiver chain. */
function renderSdkSignature(signature: string): React.ReactNode {
    const parenIdx = signature.indexOf("(");
    const head = parenIdx >= 0 ? signature.slice(0, parenIdx) : signature;
    const tail = parenIdx >= 0 ? signature.slice(parenIdx) : "";
    const lastDot = head.lastIndexOf(".");
    const methodName = head.slice(lastDot + 1);
    if (!methodName) return signature;
    const prefix = head.slice(0, lastDot + 1);
    // NOTE: keep the pieces on ONE line with no whitespace between them — the
    // signature <code> preserves whitespace, so any newline/indent here would
    // split the signature across lines. Returned as an array (no JSX text nodes).
    // display:inline is set INLINE (not only via the class) as a hard guarantee the
    // method stays in the inline flow — the Linaria class can collide with another
    // styled block's hash (observed: it shared `apmrvhc` with ApiRefItemDefinitionsItem,
    // which is display:flex;flex-direction:column, knocking the method onto its own
    // line). Inline style beats any such class rule and ships in the (fresh) JS bundle.
    return [prefix, <strong key="m" className={cn.ApiRefItemSdkMethod} part="sdk-method" style={{ display: "inline", fontWeight: "var(--xyd-font-weight-bold, 700)" }}>{methodName}</strong>, tail]
}

function $SdkHeader({ signature, method, path, matchPath }: {
    signature: string,
    method: string,
    path: string,
    matchPath?: string,
}) {
    // No language <select> here — the code-sample language switcher below is the
    // single, page-shared control (it drives this signature's language too).
    return <div className={cn.ApiRefItemSdkHeader} part="sdk-header">
        {/* whiteSpace inline (not only in the linaria class): `white-space` is an
            inherited property and the signature <code> sets none of its own, so this
            propagates down to the code + its <strong> and keeps the whole signature
            on ONE line. Inline so it wins over any rule and ships in the JS bundle
            (not the separately-cached atlas stylesheet). */}
        <div className={cn.ApiRefItemSdkSignature} part="sdk-signature" style={{ whiteSpace: "nowrap" }}>
            <Code>{renderSdkSignature(signature)}</Code>
        </div>
        <$Navbar label={method} subtitle={path} matchSubtitle={matchPath} />
    </div>
}

function $IntroHeader({ reference, withoutTitle }: ApiRefItemProps & { withoutTitle?: boolean }) {
    const sdkTypes = useSdkTypes();
    const sdkLang = useSdkLanguage();
    let topNavbar;

    switch (reference?.category) {
        case ReferenceCategory.REST: {
            const ctx = reference.context as OpenAPIReferenceContext

            if (!ctx || !ctx.method || !ctx.fullPath) {
                break;
            }

            // SDK-native mode: show the method SIGNATURE (per the shared language)
            // above the HTTP method + path, with the single language selector.
            const signature = sdkTypes?.enabled && sdkLang && ctx.sdk?.signatures
                ? ctx.sdk.signatures[sdkLang.language]
                : undefined;
            if (signature && sdkLang) {
                topNavbar = <$SdkHeader
                    signature={signature}
                    method={ctx.method}
                    path={ctx.fullPath}
                    matchPath={ctx.path}
                />
                break;
            }

            // TODO: finish subitlte from ref
            topNavbar = <$Navbar
                label={ctx.method}
                subtitle={`${ctx.fullPath}`}
                matchSubtitle={ctx.path}
            />
            break;
        }
        case ReferenceCategory.MCP: {
            const ctx = reference.context as { toolName?: string; resourceUri?: string } | undefined
            if (!ctx) break;
            const label = ctx.toolName ? "tool" : ctx.resourceUri ? "resource" : "mcp"
            const subtitle = ctx.toolName || ctx.resourceUri || ""
            topNavbar = <$Navbar
                label={label}
                subtitle={subtitle}
                matchSubtitle={subtitle}
            />
            break;
        }
        case ReferenceCategory.CLI: {
            const ctx = reference.context as { fullPath?: string; path?: string } | undefined
            if (!ctx?.fullPath) break;
            // The usage formula, e.g. `xyd components install <component>` — no
            // method badge (a CLI command has no HTTP "method").
            topNavbar = <$Navbar
                subtitle={ctx.fullPath}
                matchSubtitle={ctx.path || ""}
            />
            break;
        }
    }
    return <>
        {withoutTitle ? null : <$Title title={reference.title} />}

        {topNavbar}

        {reference.description}
    </>
}

function $Authorization({ reference }: ApiRefItemProps) {
    if (!reference.context) {
        return null;
    }

    const context = reference.context as OpenAPIReferenceContext;

    if (!context.scopes || !context.scopes.length) {
        return null;
    }

    return <div>
        <div className={cn.ApiRefItemDefinitionsItem}>
            <div part="header">
                <$Subtitle title="Scopes" />
            </div>

            <$DefinitionBody definition={{
                title: "",
                properties: [],
                description: <>
                    Required scopes: {context.scopes.map(s => <Code>{s}</Code>)}
                </>
            }}
            />
        </div>
    </div>
}

const VariantContext = createContext<{
    setVariant: (variant: DefinitionVariant) => void,
    variant?: DefinitionVariant,
    variantToggles: VariantToggleConfig[],
    selectedValues: Record<string, string>,
    setSelectedValue: (key: string, value: string) => void,
    variants: DefinitionVariant[],
}>({
    variant: undefined,
    setVariant: () => {
    },
    variantToggles: [],
    selectedValues: {},
    setSelectedValue: () => {
    },
    variants: [],
});

function $Definitions({
    kind,
    reference
}: ApiRefItemProps) {
    let argDefinition: Definition | undefined
    let definitions = reference?.definitions || []

    // sidebar-as-language SDK flavors (keepRest enrichment): REST definitions
    // tagged `sdkFlavor: http` coexist with SDK-type definitions (`sdkLang`
    // variants). The active page-wide language decides which set renders —
    // an SDK language shows the SDK Parameters/Returns; anything else (the
    // raw-HTTP/cURL entry, or a stale stored value) shows the REST view.
    // Gated on http-flagged defs existing so legacy runtime enrichment
    // (REST defs REPLACED — apitoolchain) keeps its current behavior.
    const defsSdkTypes = useSdkTypes();
    const defsSdkLang = useSdkLanguage();
    const isHttpDef = (d: Definition) => !!d.meta?.some(m => m.name === "sdkFlavor" && m.value === "http")
    const isSdkDef = (d: Definition) => !!d.variants?.some(v => v.meta?.some(m => m.name === "sdkLang"))
    if (defsSdkTypes?.enabled && defsSdkLang && definitions.some(isHttpDef)) {
        const httpMode = !defsSdkTypes.languages?.some(l => l.language === defsSdkLang.language)
        definitions = definitions.filter(d => httpMode ? !isSdkDef(d) : !isHttpDef(d))
    }

    if (reference?.category === ReferenceCategory.GRAPHQL) {
        const gqlDefinitions: Definition[] = []

        // First find the arguments definition
        reference?.definitions?.forEach(definition => {
            const foundArgs = definition?.meta?.find(meta => {
                return meta.name === "type" && meta.value === "arguments"
            })

            if (foundArgs) {
                argDefinition = definition
            } else {
                gqlDefinitions.push(definition)
            }
        })

        // Process each definition to merge argument properties
        definitions = gqlDefinitions
            .filter(definition => definition?.properties?.length)
            .map(definition => {
                if (!definition.properties?.length) return definition

                // For each property in the definition
                const updatedProperties = definition.properties.map(prop => {
                    // Find matching variant in argDefinition by symbolName
                    const matchingVariant = argDefinition?.variants?.find(variant => {
                        const symbolMeta = variant.meta?.find(m => m.name === 'symbolName')
                        return symbolMeta?.value === prop.name
                    })

                    if (matchingVariant) {
                        // Add meta flag to indicate this property has arguments, but only if it doesn't already have it
                        const meta = prop.meta || []
                        if (!meta.some(m => m.name === 'hasArguments')) {
                            meta.push({
                                name: 'hasArguments', // TODO: better solution in the future
                                value: 'true'
                            })
                        }

                        // Merge properties from the matching variant
                        return {
                            ...prop,
                            meta,
                            properties: matchingVariant.properties || []
                        }
                    }

                    return prop
                })

                return {
                    ...definition,
                    properties: updatedProperties
                }
            })
    }

    return <atlas-apiref-definitions className={cn.ApiRefItemDefinitionsHost}>
        <$Authorization reference={reference} />

        {definitions?.map((definition, i) => {
            if (kind === "secondary") {
                return <$DefinitionBody key={i} definition={definition} />
            }

            return <$VariantsProvider key={i} definition={definition}>
                <div>
                    {
                        definition?.title ? <div key={i} className={cn.ApiRefItemDefinitionsItem}>
                            <div part="header">
                                <$Subtitle title={definition.title} />
                                <div part="controls">
                                    <$VariantSelects />
                                </div>
                            </div>

                            <$DefinitionBody definition={definition} />
                        </div> : null
                    }
                </div>
            </$VariantsProvider>
        })}
    </atlas-apiref-definitions>
}

function $VariantsProvider({ definition, children }: {
    definition: Definition,
    children: React.ReactNode
}) {
    const variants = definition.variants || [];
    const variantMetas = variants.reduce((acc, variant) => {
        const allMetaNames = variant.meta?.reduce((metaAcc, meta) => ({
            ...metaAcc,
            [meta.name]: 1,
        }), {}) || {}


        return {
            ...acc,
            ...allMetaNames,
        }
    }, {});
    const variantToggles = (useVariantToggles() || []).filter(toggle => variantMetas[toggle.key])

    // The `sdkLang` toggle is driven by the page-shared SDK language (one control
    // switches every operation's header + types together), not local state.
    const sdkLang = useSdkLanguage();

    const [selectedValues, setSelectedValues] = useState<Record<string, string>>(() => {
        const initial: Record<string, string> = {};
        variantToggles.forEach(toggle => {
            initial[toggle.key] = toggle.defaultValue;
        });
        // Only definitions whose variants actually carry `sdkLang` follow the
        // page-wide language — injecting it unconditionally would make plain
        // status/contentType variants (e.g. keepRest REST responses) unmatchable,
        // freezing their selects on variants[0].
        if (sdkLang && variantMetas["sdkLang"]) initial.sdkLang = sdkLang.language;
        return initial;
    });

    useEffect(() => {
        if (!sdkLang || !variantMetas["sdkLang"]) return;
        setSelectedValues(prev => prev.sdkLang === sdkLang.language ? prev : { ...prev, sdkLang: sdkLang.language });
    }, [sdkLang?.language]);

    const setSelectedValue = useCallback((key: string, value: string) => {
        setSelectedValues(prev => ({ ...prev, [key]: value }));
    }, []);


    const [variant, setVariant] = useState<DefinitionVariant | undefined>(() => {
        return findMatchingVariant(variants, selectedValues);
    });

    useEffect(() => {
        const newVariant = findMatchingVariant(variants, selectedValues);
        setVariant(newVariant);
    }, [selectedValues, variants]);

    return <VariantContext.Provider value={{
        variant,
        setVariant,
        variantToggles,
        selectedValues,
        setSelectedValue,
        variants,
    }}>
        {children}
    </VariantContext.Provider>
}

function findMatchingVariant(variants: DefinitionVariant[], selectedValues: Record<string, string>): DefinitionVariant | undefined {
    const matchingVariant = variants.find(variant => {
        const matches = Object.entries(selectedValues).every(([key, value]) => {
            if (!value) return true; // Skip empty values
            const meta = variant.meta?.find(m => m.name === key);
            return meta?.value === value;
        });
        return matches;
    });

    return matchingVariant || variants[0];
}

function $VariantSelects() {
    const { variantToggles, selectedValues, setSelectedValue, variants } = useContext(VariantContext);
    const { contentTypes } = useContext(AtlasContext);

    if (!variants?.length) return null;

    // `sdkLang` has no per-definition select — the single page-level language
    // control (in the operation header) drives it.
    const visibleToggles = variantToggles.filter(toggle => toggle.key !== "sdkLang");

    // Create selects based on variantToggles
    return (
        <div className={""}>
            {visibleToggles.map((toggle, index) => {
                // Get all unique values for this toggle
                const availableValues = Array.from(new Set(
                    variants.map(v => {
                        const meta = v.meta?.find(m => m.name === toggle.key);
                        return meta?.value as string;
                    }).filter(Boolean)
                )).sort();

                // Get available values based on other selected values
                const filteredValues = availableValues.filter(value => {
                    // For the first toggle, show all values
                    if (index === 0) return true;

                    // For other toggles, check if there's a variant with this value and all previous selected values
                    return variants.some(variant => {
                        // First check if this variant has the value we're checking
                        const hasValue = variant.meta?.some(m => m.name === toggle.key && m.value === value);
                        if (!hasValue) return false;

                        // Then check if it matches all previous selected values
                        return variantToggles.slice(0, index).every(prevToggle => {
                            const selectedValue = selectedValues[prevToggle.key];
                            if (!selectedValue) return true; // Skip empty values

                            const meta = variant.meta?.find(m => m.name === prevToggle.key);
                            return meta?.value === selectedValue;
                        });
                    });
                });

                // If no values available, use the current value
                const displayValues = filteredValues.length > 0 ? filteredValues :
                    (selectedValues[toggle.key] ? [selectedValues[toggle.key]] : availableValues);

                // atlas.contentTypes: a content-type select with fewer types
                // than its minimum is not shown (the selected one still applies)
                if (toggle.key === "contentType" && !contentTypesShown(displayValues.length, contentTypes)) {
                    return null;
                }

                return (
                    <select
                        key={toggle.key}
                        value={selectedValues[toggle.key] || ''}
                        onChange={(e) => {
                            const newValue = e.target.value;
                            setSelectedValue(toggle.key, newValue);

                            // For the first toggle (status), check if current content type is still valid
                            if (index === 0 && variantToggles.length > 1) {
                                const contentTypeKey = variantToggles[1].key;
                                const currentContentType = selectedValues[contentTypeKey];

                                if (currentContentType) {
                                    // Check if current content type is valid for new status
                                    const isValid = variants.some(variant => {
                                        const statusMeta = variant.meta?.find(m => m.name === toggle.key);
                                        const contentTypeMeta = variant.meta?.find(m => m.name === contentTypeKey);
                                        return statusMeta?.value === newValue && contentTypeMeta?.value === currentContentType;
                                    });

                                    // If not valid, reset content type
                                    if (!isValid) {
                                        setSelectedValue(contentTypeKey, '');
                                    }
                                }
                            } else if (index < variantToggles.length - 1) {
                                // For other toggles, reset all toggles after this one
                                // Only if there are toggles after this one
                                variantToggles.slice(index + 1).forEach(nextToggle => {
                                    setSelectedValue(nextToggle.key, '');
                                });
                            }
                        }}
                    >
                        {displayValues.map(value => (
                            <option key={value} value={value}>
                                {value}
                            </option>
                        ))}
                    </select>
                );
            })}
        </div>
    );
}

interface DefinitionBodyProps {
    definition: Definition
}

function $DefinitionBody(props: DefinitionBodyProps) {
    const { definition } = props;
    const { variant } = useContext(VariantContext);

    let apiRefProperties: React.ReactNode | null = null;

    // SDK-type view: the params/response type is a single root (`query
    // SessionListParams`) whose fields should show, not hide behind a toggle.
    const isSdk = variant?.meta?.some(m => m.name === "sdkLang");

    if (variant) {
        if (variant.properties?.length) {
            apiRefProperties = <ApiRefProperties properties={variant.properties} />;
        } else if (variant.rootProperty) {
            apiRefProperties = <ApiRefProperties properties={[variant.rootProperty]} defaultExpanded={isSdk} />;
        }
    } else {
        if (definition.properties?.length) {
            apiRefProperties = <ApiRefProperties properties={definition.properties} />;
        } else if (definition.rootProperty) {
            apiRefProperties = <ApiRefProperties properties={[definition.rootProperty]} />;
        }
    }

    const getMetaInfo = (meta: Meta[] | undefined) => {
        if (!meta?.length) return null;

        const minimum = meta.find(m => m.name === 'minimum')?.value;
        const maximum = meta.find(m => m.name === 'maximum')?.value;
        const example = meta.find(m => m.name === 'example')?.value;

        const rangeInfo: string[] = [];
        if (minimum !== undefined && maximum !== undefined) {
            rangeInfo.push(`Required range: ${minimum} <= x <= ${maximum}`);
        } else if (minimum !== undefined) {
            rangeInfo.push(`Required range: x >= ${minimum}`);
        } else if (maximum !== undefined) {
            rangeInfo.push(`Required range: x <= ${maximum}`);
        }

        const exampleInfo = example ? [`Examples:`, `"${example}"`] : [];

        return [...rangeInfo, ...exampleInfo].length > 0 ? (
            <div style={{
                marginTop: '1rem',
                marginBottom: '1rem',
                color: 'var(--color-text-secondary)',
                fontSize: '0.875rem'
            }}>
                {rangeInfo.map((info, i) => (
                    <div key={`range-${i}`}>{info}</div>
                ))}
                {exampleInfo.length > 0 && (
                    <>
                        <div>{exampleInfo[0]}</div>
                        <div>{exampleInfo[1]}</div>
                    </>
                )}
            </div>
        ) : null;
    };

    const metaInfo = variant ? getMetaInfo(variant.meta) : getMetaInfo(definition.meta);
    const description = variant ? variant.description : definition.description;
    const metaDescription = definitionMetaDescription(variant ? variant : definition);

    return <div className={cn.DefinitionBody}>
        {
            description && <div>
                {description}
            </div>
        }
        {
            metaDescription && <div>
                {metaDescription}
            </div>
        }

        {metaInfo}

        {apiRefProperties}
    </div>
}

interface NavbarProps {
    label?: string
    subtitle: string
    matchSubtitle?: string
}

function $Navbar({ label, subtitle, matchSubtitle }: NavbarProps) {
    const renderSubtitle = () => {
        if (!matchSubtitle) {
            return subtitle;
        }

        const index = subtitle.indexOf(matchSubtitle);
        if (index === -1) {
            return subtitle;
        }

        const before = subtitle.substring(0, index);
        const match = subtitle.substring(index, index + matchSubtitle.length);
        const after = subtitle.substring(index + matchSubtitle.length);

        return (
            <span>
                {before}
                <Text size="inherit" as="span" weight="bold">
                    {match}
                </Text>
                {after}
            </span>
        );
    };

    return <>
        <div className={cn.ApiRefItemNavbarHost}>
            <div className={cn.ApiRefItemNavbarContainer}>
                {label ? (
                    <div className={cn.ApiRefItemNavbarLabel}>
                        {/* TODO: in the future not only for REST */}
                        <div data-active="true" data-atlas-oas-method={label.toUpperCase()}>
                            <Badge size="xs">
                                {label.toUpperCase()}
                            </Badge>
                        </div>
                    </div>
                ) : null}
                <div
                    className={cn.ApiRefItemNavbarSubtitle}
                >
                    {renderSubtitle()}
                </div>
            </div>
        </div>
    </>
}

function $Title({ title }: { title: string }) {
    return <>
        <Heading size={1}>
            {title}
        </Heading>
    </>
}

function $Subtitle({ title }: { title: string }) {
    return <>
        <Heading size={3}>
            {title}
        </Heading>
    </>
}

function definitionMetaDescription(definition: Definition | DefinitionVariant): string {
    if (definition.meta?.length) {
        const descriptionMeta = definition.meta.find(meta => meta.name === 'definitionDescription');
        if (descriptionMeta) {
            return descriptionMeta.value as string || "";
        }
    }

    return "";
}