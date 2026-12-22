import {type ReactNode, ViewTransition} from "react";

/**
 * Wraps a whole page so its content fades in after the colour has landed.
 * It has to be the outermost thing a page renders, or React won't run it.
 */
export function PageFade({children}: {children: ReactNode}) {
    return (
        <ViewTransition enter="body" default="none">
            <div>{children}</div>
        </ViewTransition>
    );
}
