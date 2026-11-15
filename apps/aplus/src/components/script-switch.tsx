"use client";
import { useEffect } from "react";
import { latinToCyrillicSafe } from "@/lib/translit";

const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "CODE", "PRE", "NOSCRIPT", "SVG"]);
const ATTRS = ["placeholder", "aria-label", "title", "alt"];
const LATIN = /[A-Za-zʻ‘’']/;

// Asl lotin matnlar — lotinga qaytishda tiklash uchun
const originalText = new WeakMap<Text, string>();
const originalAttr = new WeakMap<Element, Record<string, string>>();

function skip(el: Element | null): boolean {
  for (let e = el; e; e = e.parentElement) {
    // [hidden] — React oqim (streaming) bo'lagi hali joyiga qo'yilmagan: unga tegilsa hydration xatosi (#36342f) chiqadi
    if (SKIP.has(e.tagName.toUpperCase()) || e.hasAttribute("data-no-translit") || e.hasAttribute("hidden") || (e as HTMLElement).isContentEditable) return true;
  }
  return false;
}

function convertText(node: Text) {
  const v = node.nodeValue ?? "";
  if (!LATIN.test(v) || skip(node.parentElement)) return;
  const next = latinToCyrillicSafe(v);
  if (next === v) return;
  originalText.set(node, v);
  node.nodeValue = next;
}

function convertAttrs(el: Element) {
  if (skip(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v || !LATIN.test(v)) continue;
    const saved = originalAttr.get(el) ?? {};
    saved[a] = v;
    originalAttr.set(el, saved);
    el.setAttribute(a, latinToCyrillicSafe(v));
  }
}

function convertTree(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return convertText(root as Text);
  if (!(root instanceof Element)) return;
  convertAttrs(root);
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) convertText(n as Text);
    else convertAttrs(n as Element);
  }
}

function restoreTree(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n: Node | null = root; n; n = walker.nextNode()) {
    if (n.nodeType === Node.TEXT_NODE) {
      const o = originalText.get(n as Text);
      if (o !== undefined) (n as Text).nodeValue = o;
    } else if (n instanceof Element) {
      const o = originalAttr.get(n);
      if (o) for (const [k, v] of Object.entries(o)) n.setAttribute(k, v);
    }
  }
}

/**
 * Butun interfeys foydalanuvchi tanlagan yozuvda: kirill tanlansa — sahifadagi lotin matn avtomatik o'giriladi
 * (yangi paydo bo'lgan matn ham — MutationObserver). Savollar serverda allaqachon kirillda keladi.
 */
export function ScriptSwitch({ script }: { script: "latin" | "cyrillic" }) {
  useEffect(() => {
    document.documentElement.lang = script === "cyrillic" ? "uz-Cyrl" : "uz";
    if (script !== "cyrillic") {
      restoreTree(document.body);
      return;
    }
    // React sahifani «tiriltirib» (hydration) bo'lguncha matnga tegmaymiz — aks holda #36342f va $RS (parentNode) xatolari.
    // Yangi paydo bo'lgan matn qisqa kechikish bilan (to'plab) o'giriladi.
    const pending = new Set<Node>();
    let timer: number | undefined;
    const flush = () => {
      timer = undefined;
      obs.disconnect();
      pending.forEach((n) => {
        if (!n.isConnected) return;
        if (n.nodeType === Node.TEXT_NODE) convertText(n as Text);
        else convertTree(n);
      });
      pending.clear();
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    const obs = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "characterData") pending.add(m.target);
        else m.addedNodes.forEach((n) => pending.add(n));
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(flush, 400);
    });
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      convertTree(document.body);
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    const kick = () => window.setTimeout(start, 300);
    if (document.readyState === "complete") kick();
    else window.addEventListener("load", kick, { once: true });
    return () => { window.removeEventListener("load", kick); window.clearTimeout(timer); obs.disconnect(); };
  }, [script]);
  return null;
}
