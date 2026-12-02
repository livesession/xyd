import { css } from "@linaria/core";

export default {
    ContentDecoratorHost: css`
        @layer components {
            --space-small: 8px;
            --space-medium: 16px;
            --space-large: 20px;
            --space-xlarge: 24px;
            --space-xxlarge: 32px;
            --space-2xlarge: 50px;

            font-size: var(--xyd-font-size-medium);
            line-height: var(--xyd-line-height-medium);

            p:not(li p):not(ul p):not(xyd-callout p):not(xyd-codetabs p):not(xyd-guidecard p):not([data-button="true"] p) {
                margin-top: var(--space-medium);
            }

            button {
                p {
                    color: var(--xyd-button-primary-color);
                }
            }

            & > img, p > img {
                margin-top: var(--space-medium);
            }

            figure {
                margin: 0;
                padding: 12px;
                background: var(--dark16);
                border-radius: 15px;
                border: 1px solid var(--dark32);
                text-align: center;
                padding-bottom: 0;

                figcaption {
                    padding: 4px;
                }
            }

            blockquote {
                margin-top: var(--space-medium);
            }
            
            xyd-steps {
                margin-top: var(--space-medium);
            }
            
            table {
                margin-top: var(--space-xlarge);
                font-size: var(--xyd-font-size-small);
                line-height: var(--xyd-line-height-small);
            }
            
            details {
                &:not([data-kind="tertiary"]) {
                    --xyd-callout-bgcolor: var(--white);
                }
                margin-top: var(--space-medium);

                summary {
                    [part="summary-deep"], [part="summary-deep-label"] {
                        font-size: var(--xyd-font-size-small);
                        line-height: var(--xyd-line-height-small);
                    }
                    [part="summary-deep-label"] {
                        font-weight: bold;
                    }
                }

                &[data-kind="secondary"] {
                    code {
                        background: var(--xyd-details-bgcolor--secondary);
                    }
                }
            }

            hr {
                margin: var(--space-xxlarge) 0;
            }
            
            p {
                display: block;

                code {
                    font-size: var(--xyd-font-size-small);
                    line-height: var(--xyd-line-height-small);
                    margin: 0;
                }
            }
            
            h2,h3,h4,h5,h6 {
                margin-top: var(--space-xxlarge);
                &[data-kind="muted"] {
                    display: block;
                }
            }
            h2 {
                margin-top: var(--space-2xlarge);
            }
            h2:first-of-type {
                margin-top: var(--space-xxlarge);
            }
            /* Keyed on the data attributes rather than on h4, because the
               subtitle is lead-in text and now renders as a div — as a real h4
               directly under the page h1 it read as an h1 -> h4 level skip.
               Heading emits data-size/data-kind whatever element it renders as,
               so this matches both forms and the spacing survives the change. */
            [data-size="4"][data-kind="muted"] {
                display: block;
                margin: 4px 0 32px;
            }
            
            ul:not(xyd-tabs ul), ol:not(xyd-tabs ol) {
                margin-top: var(--space-medium);
            }
            
            xyd-codetabs, xyd-callout, xyd-guidecard, xyd-tabs {
                margin: var(--space-large) 0;
            }
            
            xyd-guidecard [part="body"]  {
                color: var(--xyd-text-color--default, var(--dark48));
                font-size: var(--xyd-font-size-small);
                line-height: var(--xyd-line-height-medium);

                p {
                    color: var(--xyd-text-color--default, var(--dark48));
                    font-size: var(--xyd-font-size-small);
                    line-height: var(--xyd-line-height-medium);
                }
            }
            
            xyd-guidecard-list xyd-guidecard {
                margin-bottom: 0;
            }

            xyd-tabs [part="buttons"] {
                font-size: var(--xyd-font-size-small);
                line-height: var(--xyd-line-height-small);
            }

            xyd-callout {
                --xyd-font-size-medium: var(--xyd-font-size-small);
            }
        
            xyd-codetabs {
                xyd-code-pre {
                    font-size: var(--xyd-font-size-xsmall);
                    line-height: var(--xyd-line-height-xsmall);
                }
            }

            xyd-breadcrumbs {
                font-size: var(--xyd-font-size-small);
                line-height: var(--xyd-line-height-small);
                margin-bottom: var(--space-small);
                font-weight: var(--xyd-font-weight-semibold);
            }

            /* The page's header controls on its title's line: when the page
               opens with its h1, the controls (drawn just before it) float to
               the line's end, one h1 line tall so they center on it. The h1
               keeps the room beside them: a heading is a table (or a flex) box,
               which never runs under a float, so a long title wraps there, and
               drops below the controls when even that room is too narrow. The
               block after the title starts below both. */
            & > [part="context-controls"][data-appearance="header"]:has(+ h1) {
                float: inline-end;
                min-height: var(--xyd-line-height-2xl);
                margin-inline-start: var(--space-xlarge);
                margin-block-end: var(--space-small);
            }
            & > [part="context-controls"][data-appearance="header"]:has(+ h1) + h1 + * {
                clear: both;
            }

            xyd-grid-decorator {
                @media (min-width: 1025px) and (max-width: 1400px) {
                    ul ul {
                        grid-template-columns: repeat(2, 1fr);
                    }
                    
                    /* Override data-cols for tablet */
                    &[data-cols] {
                        --data-cols: 2;
                    }
                }
            }

            [data-content-element]:not([data-content-element="false"]) {
                margin-top: var(--space-medium);
            }

            /* sidebar-as-TOC composed sections: joined page bodies each start
               with their own h1, which has no top margin (it's normally the
               first element of a page) — the section wrapper provides the
               separation between joined sections instead. scroll-margin keeps
               anchor scrolls (sidebar item clicks, #hash landings) from hiding
               the section heading under the sticky header stack. */
            [data-astoc-section] {
                display: block;
                scroll-margin-top: calc(var(--xyd-header-total-height, 60px) + var(--space-medium));
            }
            [data-astoc-section]:not(:first-child) {
                margin-top: var(--space-2xlarge);
            }
        }
    `
}
