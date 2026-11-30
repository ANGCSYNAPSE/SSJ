"use client";

/**
 * The automatic translation rewrites the page's text (it wraps it in new elements), while React still believes its own text
 * is where it put it. The next time React changes something beside that text (an icon on a button, a message appearing), the
 * browser refuses and the whole page breaks with "the node ... is not a child of this node". These two guards let such a
 * change go through: a node already moved is left alone, and one that cannot be placed before a moved node goes at the end.
 * They run once, as soon as the app's code loads.
 */
if (typeof window !== "undefined" && typeof Node === "function") {
  const flag = window as Window & { ssjTranslateGuard?: boolean };
  if (!flag.ssjTranslateGuard) {
    flag.ssjTranslateGuard = true;
    const remove = Node.prototype.removeChild;
    Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
      return child.parentNode === this ? (remove.call(this, child) as T) : child;
    };
    const insert = Node.prototype.insertBefore;
    Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, before: Node | null): T {
      return insert.call(this, node, before && before.parentNode !== this ? null : before) as T;
    };
  }
}

export default function TranslateGuard() {
  return null;
}
