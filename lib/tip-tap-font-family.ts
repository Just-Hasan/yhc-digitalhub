import { Mark, mergeAttributes } from "@tiptap/core";

declare module "@tiptap/core" {
    interface Commands<ReturnType> {
        fontFamilyMark: {
            setFontFamily: (fontFamily: string) => ReturnType;
            unsetFontFamily: () => ReturnType;
        };
    }
}

export const FontFamilyMark = Mark.create({
    name: "fontFamilyMark",

    addAttributes() {
        return {
            fontFamily: {
                default: null,
                parseHTML: (element) => {
                    if (typeof element === "string") return null;
                    return element.style.fontFamily || null;
                },
                renderHTML: (attributes) => {
                    if (!attributes.fontFamily) return {};
                    return {
                        style: `font-family: ${attributes.fontFamily}`,
                    };
                },
            },
        };
    },

    parseHTML() {
        return [
            {
                tag: "span",
                getAttrs: (element) => {
                    if (typeof element === "string") return false;
                    return element.style?.fontFamily ? {} : false;
                },
            },
        ];
    },

    renderHTML({ HTMLAttributes }) {
        return ["span", mergeAttributes(HTMLAttributes), 0];
    },

    addCommands() {
        return {
            setFontFamily:
                (fontFamily: string) =>
                    ({ commands }) =>
                        commands.setMark(this.name, { fontFamily }),
            unsetFontFamily:
                () =>
                    ({ commands }) =>
                        commands.unsetMark(this.name),
        };
    },
});