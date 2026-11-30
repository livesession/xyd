import React, {} from "react";

import {ApiRefItem} from "@/components/ApiRef";
import {useTitleActions} from "@/components/Atlas/AtlasContext";

import {MDXCommonAtlasProps} from "./types";

export function AtlasPrimary<T>(props: MDXCommonAtlasProps<T>) {
    // the page's title-line actions go to its first reference alone
    const titleActions = useTitleActions()

    return <>
        {
            props.references?.map((reference, i) =>
                <ApiRefItem
                    key={i}
                    reference={{
                        ...reference
                    }}
                    kind={props.apiRefItemKind || undefined}
                    titleActions={i === 0 ? titleActions : undefined}
                />
            )
        }
    </>
}