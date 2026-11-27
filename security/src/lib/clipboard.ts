// src/lib/clipboard.ts
export async function copyToClipboard(text: string): Promise<boolean> {
    try {
        if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }
        return legacyCopy(text);
    } catch (err) {
        console.warn("[clipboard] navigator.clipboard failed, falling back:", err);
        return legacyCopy(text);
    }
}

function legacyCopy(text: string): boolean {
    if (typeof document === "undefined") return false;
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "0";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, textarea.value.length);
    let success = false;
    try {
        success = document.execCommand("copy");
    } catch {
        success = false;
    }
    document.body.removeChild(textarea);
    return success;
}

