import { css } from "@linaria/core";

export const ContextInstallHost = css`
    @keyframes xydContextInstallIn {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
    }

    @layer defaults {
        display: inline-flex;

        button[part="context-install-trigger"] {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: var(--dark16);
            border: 1px solid transparent;
            border-radius: var(--xyd-border-radius-large);
            padding: 6px 12px;
            cursor: pointer;
            font: inherit;
            color: var(--dark100);
            transition: background 0.15s;
        }
        button[part="context-install-trigger"]:hover,
        button[part="context-install-trigger"][data-state="open"] {
            background: var(--dark32);
        }
        span[part="context-install-trigger-icon"] {
            display: inline-flex;
            align-items: center;
        }
        span[part="context-install-trigger-label"] {
            font-size: var(--xyd-font-size-small);
            font-weight: var(--xyd-font-weight-semibold);
            white-space: nowrap;
        }
        span[part="context-install-chevron"] {
            display: inline-flex;
            align-items: center;
            color: var(--dark64);
        }
        span[part="context-install-chevron"] svg {
            transition: transform 0.15s;
        }
        button[part="context-install-trigger"][data-state="open"] span[part="context-install-chevron"] svg {
            transform: rotate(180deg);
        }
    }
`

// Popover.Content renders in a portal — style via :global on the part.
export const globals = css`
    :global() {
        [part="context-install-content"][data-state="open"] {
            animation: xydContextInstallIn 0.12s ease-out;
        }
        [part="context-install-content"] {
            display: flex;
            flex-direction: column;
            gap: 12px;
            width: min(560px, calc(100vw - 32px));
            background: var(--white);
            border: 1px solid var(--dark16);
            border-radius: var(--xyd-border-radius-large);
            box-shadow: 0 12px 32px rgba(0, 0, 0, 0.12);
            padding: 16px;
            z-index: 50;
            color: var(--dark100);

            [part="context-install-description"] {
                margin: 0;
                font-size: var(--xyd-font-size-medium);
                line-height: 1.5;
                color: var(--dark80, var(--dark100));
            }
            [part="context-install-link"] {
                color: var(--color-primary, inherit);
                text-decoration: none;
                font-weight: var(--xyd-font-weight-medium, 500);
            }
            [part="context-install-link"]:hover {
                text-decoration: underline;
            }

            [part="context-install-tabs"] {
                display: flex;
                gap: 4px;
                overflow-x: auto;
                border-bottom: 1px solid var(--dark16);
                scrollbar-width: none;
            }
            [part="context-install-tab"] {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                flex-shrink: 0;
                padding: 8px 10px;
                margin-bottom: -1px;
                border: 0;
                border-bottom: 2px solid transparent;
                background: transparent;
                cursor: pointer;
                font: inherit;
                font-size: var(--xyd-font-size-medium);
                color: var(--dark64);
                white-space: nowrap;
            }
            [part="context-install-tab"]:hover {
                color: var(--dark100);
            }
            [part="context-install-tab"][aria-selected="true"] {
                color: var(--dark100);
                font-weight: var(--xyd-font-weight-semibold);
                border-bottom-color: var(--color-primary, var(--dark100));
            }
            [part="context-install-tab"]:focus-visible {
                outline: 2px solid var(--color-primary, var(--dark100));
                outline-offset: -2px;
                border-radius: var(--xyd-border-radius-medium);
            }
            [part="context-install-tab-icon"] {
                display: inline-flex;
                align-items: center;
            }

            [part="context-install-panel"] {
                position: relative;
                display: flex;
                align-items: flex-start;
                border-radius: var(--xyd-border-radius-medium);
                background: var(--xyd-code-bgcolor, var(--dark16));
                border: 1px solid var(--xyd-code-border-color, transparent);
            }
            [part="context-install-code"] {
                flex: 1;
                min-width: 0;
                margin: 0;
                padding: 12px;
                font-family: var(--xyd-font-family-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
                font-size: 13px;
                line-height: 1.6;
                counter-reset: xyd-install-line;
                background: transparent;
            }
            /* a long command wraps, its continuation under its first character */
            [part="context-install-line"] {
                display: block;
                min-height: 1.6em;
                counter-increment: xyd-install-line;
                white-space: pre-wrap;
                overflow-wrap: anywhere;
                padding-left: calc(1.5em + 12px);
                text-indent: calc(-1.5em - 12px);
            }
            [part="context-install-line"]::before {
                content: counter(xyd-install-line);
                display: inline-block;
                width: 1.5em;
                margin-right: 12px;
                text-indent: 0;
                text-align: right;
                color: var(--dark48, var(--dark64));
                user-select: none;
            }
            /* beside the code, never over it */
            [part="context-install-copy"] {
                flex-shrink: 0;
                margin: 8px 8px 8px 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                width: 32px;
                height: 32px;
                border: 0;
                border-radius: var(--xyd-border-radius-medium);
                background: var(--dark16);
                color: var(--dark80, var(--dark100));
                cursor: pointer;
            }
            [part="context-install-copy"]:hover {
                background: var(--dark32);
            }
        }
    }
`
