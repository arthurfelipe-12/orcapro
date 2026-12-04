"use client";
import { useEffect, useState } from "react";

export function useRascunho<T extends object>(chave: string, inicial: T) {
  const [dados, setDados] = useState<T>(() => {
    if (typeof window === "undefined") return inicial;
    try {
      const salvo = localStorage.getItem(chave);
      if (!salvo) return inicial;
      const lido = JSON.parse(salvo);
      // se a estrutura mudou, descarta o rascunho velho
      const mesmasChaves = Object.keys(inicial).every((k) => k in lido);
      return mesmasChaves ? { ...inicial, ...lido } : inicial;
    } catch {
      return inicial;
    }
  });

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(chave, JSON.stringify(dados));
      } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [chave, dados]);

  function descartar() {
    try {
      localStorage.removeItem(chave);
    } catch {}
    setDados(inicial);
  }

  return { dados, setDados, descartar };
}
