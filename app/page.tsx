"use client"; // esta página se ejecuta en el navegador

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";

const supabase = createClient();

type Deporte = { id: string; nombre: string };
type Campeonato = { id: string; nombre: string; deporte_id: string };

export default function Inicio() {
  const [campeonatos, setCampeonatos] = useState<Campeonato[]>([]);
  const [deportes, setDeportes] = useState<Deporte[]>([]);
  const [organizacionId, setOrganizacionId] = useState("");
  const [nombre, setNombre] = useState("");
  const [deporteId, setDeporteId] = useState("");
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [recarga, setRecarga] = useState(0);

  // Lee los datos al abrir la página y después de crear
  useEffect(() => {
    Promise.all([
      supabase.from("campeonatos").select("id, nombre, deporte_id")
        .order("creado_en", { ascending: false }),
      supabase.from("deportes").select("id, nombre").order("nombre"),
      supabase.from("organizaciones").select("id")
        .eq("slug", "organizacion-prueba").single(),
    ]).then(([c, d, o]) => {
      const fallo = c.error || d.error || o.error;
      if (fallo) return setError(fallo.message);
      setCampeonatos(c.data ?? []);
      setDeportes(d.data ?? []);
      setOrganizacionId(o.data?.id ?? "");
    });
  }, [recarga]);

  async function crear(e: FormEvent) {
    e.preventDefault(); // evita que la página se recargue
    setError("");
    setGuardando(true);

    // slug: texto para el enlace, por ejemplo "copa-barrial-1a2b3c4d"
    const base = nombre.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const slug = `${base}-${crypto.randomUUID().slice(0, 8)}`;

    const { error } = await supabase.from("campeonatos").insert({
      nombre: nombre.trim(),
      slug,
      deporte_id: deporteId,
      organizacion_id: organizacionId,
    });

    setGuardando(false);
    if (error) return setError(error.message);
    setNombre("");
    setRecarga((n) => n + 1);
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="mb-6 text-2xl font-bold">Campeonatos</h1>

      <form onSubmit={crear} className="mb-8 flex flex-col gap-3">
        <input
          className="rounded border p-2"
          placeholder="Nombre del campeonato"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        <select
          className="rounded border bg-background p-2"
          value={deporteId}
          onChange={(e) => setDeporteId(e.target.value)}
          required
        >
          <option value="">Elige un deporte</option>
          {deportes.map((d) => (
            <option key={d.id} value={d.id}>{d.nombre}</option>
          ))}
        </select>
        <button
          className="rounded bg-blue-600 p-2 text-white disabled:opacity-50"
          disabled={guardando || !organizacionId || !nombre.trim()}
        >
          {guardando ? "Guardando..." : "Crear campeonato"}
        </button>
      </form>

      {error && <p className="mb-4 text-red-600">{error}</p>}

      <ul className="flex flex-col gap-2">
        {campeonatos.map((c) => (
          <li key={c.id} className="rounded border p-3">
            <strong>{c.nombre}</strong>
            <span className="ml-2 text-sm opacity-70">
              {deportes.find((d) => d.id === c.deporte_id)?.nombre}
            </span>
          </li>
        ))}
      </ul>
    </main>
  );
}