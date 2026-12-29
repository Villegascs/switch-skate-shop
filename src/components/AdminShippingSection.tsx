"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Boxes,
  Edit3,
  Globe,
  MapPin,
  Plus,
  Store,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import {
  SHIPPING_PROVIDER_LABELS,
  ShippingMethod,
  ShippingProviderCode,
  ShippingZone,
  centsToEur,
  eurToCents,
  formatEur,
} from "@/lib/types";

export function AdminShippingSection({
  zones,
  methods,
  onZonesChange,
  onMethodsChange,
  notify,
}: {
  zones: ShippingZone[];
  methods: ShippingMethod[];
  onZonesChange: React.Dispatch<React.SetStateAction<ShippingZone[]>>;
  onMethodsChange: React.Dispatch<React.SetStateAction<ShippingMethod[]>>;
  notify: (msg: string) => void;
}) {
  const [editingZone, setEditingZone] = useState<{
    id?: string;
    code: string;
    name: string;
    countryCodesText: string;
    postalPrefixesText: string;
    enabled: boolean;
    blocked_message: string;
    sort_order: number;
  } | null>(null);

  const [editingMethod, setEditingMethod] = useState<{
    id?: string;
    zone_id: string;
    code: string;
    type: "pickup" | "home_delivery";
    provider_code: ShippingProviderCode;
    name: string;
    description: string;
    store_address: string;
    priceEur: string;
    freeThresholdEur: string;
    bulkySurchargeEur: string;
    allow_bulky: boolean;
    estimated_days_label: string;
    enabled: boolean;
    sort_order: number;
  } | null>(null);

  const [saving, setSaving] = useState(false);

  async function handleToggleZone(zone: ShippingZone) {
    const nextEnabled = !zone.enabled;
    const res = await fetch("/api/admin/shipping", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "zone",
        payload: { ...zone, enabled: nextEnabled },
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { zone: ShippingZone };
      onZonesChange((prev) =>
        prev.map((z) => (z.id === zone.id ? data.zone : z))
      );
      notify(
        `Zona "${zone.name}": ${nextEnabled ? "Habilitada" : "Deshabilitada"}`
      );
    }
  }

  async function handleSaveZone(e: React.FormEvent) {
    e.preventDefault();
    if (!editingZone) return;
    setSaving(true);
    try {
      const country_codes = editingZone.countryCodesText
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);
      const postal_prefixes = editingZone.postalPrefixesText
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "zone",
          payload: {
            id: editingZone.id,
            code: editingZone.code,
            name: editingZone.name,
            country_codes: country_codes.length > 0 ? country_codes : ["ES"],
            postal_prefixes,
            enabled: editingZone.enabled,
            blocked_message: editingZone.blocked_message,
            sort_order: editingZone.sort_order,
          },
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { zone: ShippingZone };
        onZonesChange((prev) => {
          const exists = prev.some((z) => z.id === data.zone.id);
          return exists
            ? prev.map((z) => (z.id === data.zone.id ? data.zone : z))
            : [...prev, data.zone];
        });
        setEditingZone(null);
        notify("Zona de envío guardada correctamente");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteZone(zone: ShippingZone) {
    const res = await fetch(
      `/api/admin/shipping?entity=zone&id=${encodeURIComponent(zone.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      onZonesChange((prev) => prev.filter((z) => z.id !== zone.id));
      onMethodsChange((prev) => prev.filter((m) => m.zone_id !== zone.id));
      notify(`Zona "${zone.name}" eliminada`);
    }
  }

  async function handleToggleMethod(method: ShippingMethod) {
    const nextEnabled = !method.enabled;
    const res = await fetch("/api/admin/shipping", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        entity: "method",
        payload: { ...method, enabled: nextEnabled },
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { method: ShippingMethod };
      onMethodsChange((prev) =>
        prev.map((m) => (m.id === method.id ? data.method : m))
      );
      notify(
        `Método "${method.name}": ${nextEnabled ? "Activado" : "Desactivado"}`
      );
    }
  }

  async function handleSaveMethod(e: React.FormEvent) {
    e.preventDefault();
    if (!editingMethod) return;
    setSaving(true);
    try {
      const priceCents = eurToCents(Number(editingMethod.priceEur || 0));
      const freeThresholdCents =
        editingMethod.freeThresholdEur.trim() === ""
          ? null
          : eurToCents(Number(editingMethod.freeThresholdEur));
      const bulkySurchargeCents = eurToCents(
        Number(editingMethod.bulkySurchargeEur || 0)
      );

      const res = await fetch("/api/admin/shipping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity: "method",
          payload: {
            id: editingMethod.id,
            zone_id:
              editingMethod.type === "pickup"
                ? null
                : editingMethod.zone_id || zones[0]?.id || null,
            code: editingMethod.code,
            type: editingMethod.type,
            provider_code: editingMethod.provider_code,
            name: editingMethod.name,
            description: editingMethod.description,
            store_address: editingMethod.store_address,
            price_cents: priceCents,
            free_shipping_threshold_cents: freeThresholdCents,
            bulky_surcharge_cents: bulkySurchargeCents,
            allow_bulky: editingMethod.allow_bulky,
            estimated_days_label: editingMethod.estimated_days_label,
            enabled: editingMethod.enabled,
            sort_order: editingMethod.sort_order,
          },
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as { method: ShippingMethod };
        onMethodsChange((prev) => {
          const exists = prev.some((m) => m.id === data.method.id);
          return exists
            ? prev.map((m) => (m.id === data.method.id ? data.method : m))
            : [...prev, data.method];
        });
        setEditingMethod(null);
        notify("Método y tarifa de envío guardados");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMethod(method: ShippingMethod) {
    const res = await fetch(
      `/api/admin/shipping?entity=method&id=${encodeURIComponent(method.id)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      onMethodsChange((prev) => prev.filter((m) => m.id !== method.id));
      notify(`Método "${method.name}" eliminado`);
    }
  }

  return (
    <div className="space-y-8">
      {/* Architecture Info Banner */}
      <div className="bg-[#181F26] text-white rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-mint text-[#0F172A] font-display font-extrabold text-[10px] uppercase tracking-wider">
            LOGÍSTICA SWITCH SKATE SHOP · BILBAO
          </span>
          <h2 className="font-display font-black text-lg uppercase">
            Zonas, Tarifas, Umbrales y Productos Voluminosos
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Cualquier ajuste en tarifas o umbrales se aplica al instante a los
            nuevos carritos sin alterar pedidos anteriores (que conservan su
            snapshot inmutable). Arquitectura preparada para conectar Sendcloud,
            Correos Express, SEUR, MRW o GLS mediante API.
          </p>
        </div>
      </div>

      {/* ============================================================ */}
      {/* 1. ZONAS GEOGRÁFICAS DE ENVÍO                                */}
      {/* ============================================================ */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-black text-base uppercase text-[#181F26]">
              1. Zonas Geográficas ({zones.length})
            </h3>
            <p className="text-xs text-slate-500">
              Activa o desactiva España peninsular, Baleares, Canarias, Ceuta,
              Melilla o envíos internacionales.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingZone({
                code: "nueva_zona",
                name: "",
                countryCodesText: "ES",
                postalPrefixesText: "",
                enabled: false,
                blocked_message:
                  "Actualmente no realizamos envíos a esta zona.",
                sort_order: zones.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-display font-bold uppercase tracking-wider"
          >
            <Plus className="w-3.5 h-3.5" />
            Nueva Zona
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {zones.map((zone) => {
            const zoneMethodsCount = methods.filter(
              (m) => m.zone_id === zone.id
            ).length;
            return (
              <div
                key={zone.id}
                className={`rounded-3xl border p-5 bg-white shadow-sm flex flex-col justify-between gap-4 ${
                  zone.enabled ? "border-emerald-300" : "border-slate-200"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          zone.enabled
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Globe className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="font-display font-extrabold text-sm uppercase text-[#181F26]">
                          {zone.name}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {zone.code} · {zoneMethodsCount} método(s)
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleToggleZone(zone)}
                      className={`px-3 py-1 rounded-full text-[10px] font-display font-extrabold uppercase tracking-wider transition-colors ${
                        zone.enabled
                          ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {zone.enabled ? "Activa" : "Deshabilitada"}
                    </button>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1 pt-1">
                    <div>
                      <span className="font-semibold text-slate-700">
                        Países:
                      </span>{" "}
                      {zone.country_codes.join(", ")}
                    </div>
                    <div className="truncate" title={zone.postal_prefixes.join(", ")}>
                      <span className="font-semibold text-slate-700">
                        Prefijos CP:
                      </span>{" "}
                      {zone.postal_prefixes.length > 10
                        ? `${zone.postal_prefixes.slice(0, 8).join(", ")}... (${
                            zone.postal_prefixes.length
                          } provincias)`
                        : zone.postal_prefixes.join(", ") || "Todos"}
                    </div>
                    {!zone.enabled && zone.blocked_message ? (
                      <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-2.5 py-1.5 mt-1">
                        Aviso en checkout: &ldquo;{zone.blocked_message}&rdquo;
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingZone({
                        id: zone.id,
                        code: zone.code,
                        name: zone.name,
                        countryCodesText: zone.country_codes.join(", "),
                        postalPrefixesText: zone.postal_prefixes.join(", "),
                        enabled: zone.enabled,
                        blocked_message: zone.blocked_message,
                        sort_order: zone.sort_order,
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl hover:bg-sky-50 text-brand-blue text-xs font-bold"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  {![
                    "es_peninsula",
                    "es_baleares",
                    "es_canarias",
                    "es_ceuta",
                    "es_melilla",
                    "international",
                  ].includes(zone.code) ? (
                    <button
                      type="button"
                      onClick={() => void handleDeleteZone(zone)}
                      className="p-1.5 rounded-xl hover:bg-rose-50 text-rose-600"
                      title="Eliminar zona"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============================================================ */}
      {/* 2. MÉTODOS DE ENVÍO, TARIFAS Y BULTOS VOLUMINOSOS            */}
      {/* ============================================================ */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-black text-base uppercase text-[#181F26]">
              2. Métodos de Envío y Tarifas ({methods.length})
            </h3>
            <p className="text-xs text-slate-500">
              Configura costes en euros, umbrales de envío gratuito
              post-descuento, plazos orientativos y suplementos para productos
              voluminosos.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingMethod({
                zone_id: zones[0]?.id || "zone-es-peninsula",
                code: `metodo_${Date.now().toString().slice(-4)}`,
                type: "home_delivery",
                provider_code: "manual",
                name: "",
                description: "",
                store_address: "",
                priceEur: "5.90",
                freeThresholdEur: "50",
                bulkySurchargeEur: "0",
                allow_bulky: true,
                estimated_days_label: "2-5 días laborables",
                enabled: true,
                sort_order: methods.length + 1,
              })
            }
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] text-xs font-display font-black uppercase tracking-wider shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nuevo Método de Envío
          </button>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-display font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Método</th>
                  <th className="py-3.5 px-4">Zona / Tipo</th>
                  <th className="py-3.5 px-4">Tarifa</th>
                  <th className="py-3.5 px-4">Envío Gratis</th>
                  <th className="py-3.5 px-4">Plazo / Voluminosos</th>
                  <th className="py-3.5 px-4">Estado</th>
                  <th className="py-3.5 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {methods.map((method) => {
                  const linkedZone = zones.find((z) => z.id === method.zone_id);
                  return (
                    <tr key={method.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                              method.type === "pickup"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-sky-100 text-brand-blue"
                            }`}
                          >
                            {method.type === "pickup" ? (
                              <Store className="w-5 h-5" />
                            ) : (
                              <Truck className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <div className="font-display font-bold text-xs uppercase text-[#181F26]">
                              {method.name}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {SHIPPING_PROVIDER_LABELS[method.provider_code]}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-4 text-xs">
                        {method.type === "pickup" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-bold">
                            <MapPin className="w-3 h-3" />
                            Tienda Bilbao
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
                            {linkedZone?.name || "Sin zona"}
                          </span>
                        )}
                      </td>

                      <td className="py-4 px-4 font-display font-black text-xs text-[#181F26]">
                        {method.price_cents === 0
                          ? "0,00 € (Gratis)"
                          : formatEur(centsToEur(method.price_cents))}
                      </td>

                      <td className="py-4 px-4 text-xs">
                        {method.free_shipping_threshold_cents !== null ? (
                          <span className="font-semibold text-emerald-700">
                            Desde{" "}
                            {formatEur(
                              centsToEur(method.free_shipping_threshold_cents)
                            )}
                          </span>
                        ) : (
                          <span className="text-slate-400">No aplica</span>
                        )}
                      </td>

                      <td className="py-4 px-4 text-xs space-y-0.5">
                        <div className="font-semibold text-slate-700">
                          {method.estimated_days_label}
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Boxes className="w-3 h-3" />
                          {!method.allow_bulky
                            ? "No admite voluminosos"
                            : method.bulky_surcharge_cents > 0
                            ? `Suplemento voluminoso: +${formatEur(
                                centsToEur(method.bulky_surcharge_cents)
                              )}`
                            : "Voluminosos permitidos (+0,00 €)"}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleMethod(method)}
                          className={`px-3 py-1 rounded-full text-[10px] font-display font-extrabold uppercase tracking-wider ${
                            method.enabled
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                          }`}
                        >
                          {method.enabled ? "Activo" : "Inactivo"}
                        </button>
                      </td>

                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingMethod({
                                id: method.id,
                                zone_id: method.zone_id || "",
                                code: method.code,
                                type: method.type,
                                provider_code: method.provider_code,
                                name: method.name,
                                description: method.description,
                                store_address: method.store_address,
                                priceEur: centsToEur(
                                  method.price_cents
                                ).toString(),
                                freeThresholdEur:
                                  method.free_shipping_threshold_cents !== null
                                    ? centsToEur(
                                        method.free_shipping_threshold_cents
                                      ).toString()
                                    : "",
                                bulkySurchargeEur: centsToEur(
                                  method.bulky_surcharge_cents
                                ).toString(),
                                allow_bulky: method.allow_bulky,
                                estimated_days_label:
                                  method.estimated_days_label,
                                enabled: method.enabled,
                                sort_order: method.sort_order,
                              })
                            }
                            className="p-2 rounded-xl hover:bg-sky-50 text-brand-blue"
                            title="Editar tarifa y configuración"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteMethod(method)}
                            className="p-2 rounded-xl hover:bg-rose-50 text-rose-600"
                            title="Eliminar método"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* MODAL: EDIT / CREATE SHIPPING ZONE                           */}
      {/* ============================================================ */}
      <AnimatePresence>
        {editingZone ? (
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-5 my-8"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-black text-lg uppercase text-[#181F26]">
                  {editingZone.id ? "Editar Zona de Envío" : "Crear Nueva Zona"}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingZone(null)}
                  className="p-2 rounded-full hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveZone} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nombre de la zona
                    </label>
                    <input
                      type="text"
                      required
                      value={editingZone.name}
                      onChange={(e) =>
                        setEditingZone({ ...editingZone, name: e.target.value })
                      }
                      placeholder="Ej. Islas Baleares"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Código interno
                    </label>
                    <input
                      type="text"
                      required
                      value={editingZone.code}
                      onChange={(e) =>
                        setEditingZone({ ...editingZone, code: e.target.value })
                      }
                      placeholder="es_baleares"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono text-slate-900"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Códigos ISO de País (separados por coma, o * para internacional)
                  </label>
                  <input
                    type="text"
                    required
                    value={editingZone.countryCodesText}
                    onChange={(e) =>
                      setEditingZone({
                        ...editingZone,
                        countryCodesText: e.target.value,
                      })
                    }
                    placeholder="ES"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Prefijos de Código Postal (2 primeros dígitos separados por coma)
                  </label>
                  <textarea
                    rows={2}
                    value={editingZone.postalPrefixesText}
                    onChange={(e) =>
                      setEditingZone({
                        ...editingZone,
                        postalPrefixesText: e.target.value,
                      })
                    }
                    placeholder="Ej. 07 para Baleares, 35, 38 para Canarias, 48 para Bizkaia..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-mono text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Mensaje mostrado en checkout cuando la zona está deshabilitada
                  </label>
                  <textarea
                    rows={2}
                    value={editingZone.blocked_message}
                    onChange={(e) =>
                      setEditingZone({
                        ...editingZone,
                        blocked_message: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-900"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={editingZone.enabled}
                    onChange={(e) =>
                      setEditingZone({
                        ...editingZone,
                        enabled: e.target.checked,
                      })
                    }
                  />
                  <span>Zona habilitada para envíos en el checkout</span>
                </label>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditingZone(null)}
                    className="px-5 py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider"
                  >
                    {saving ? "Guardando..." : "Guardar Zona"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ============================================================ */}
      {/* MODAL: EDIT / CREATE SHIPPING METHOD & RATE                  */}
      {/* ============================================================ */}
      <AnimatePresence>
        {editingMethod ? (
          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl space-y-5 my-8"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display font-black text-lg uppercase text-[#181F26]">
                  {editingMethod.id
                    ? "Editar Método y Tarifa"
                    : "Nuevo Método de Envío"}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingMethod(null)}
                  className="p-2 rounded-full hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveMethod} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tipo de entrega
                    </label>
                    <select
                      value={editingMethod.type}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          type: e.target.value as "pickup" | "home_delivery",
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 bg-white"
                    >
                      <option value="home_delivery">Envío a domicilio</option>
                      <option value="pickup">Recogida en tienda (Bilbao)</option>
                    </select>
                  </div>

                  {editingMethod.type === "home_delivery" ? (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Zona geográfica
                      </label>
                      <select
                        value={editingMethod.zone_id}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            zone_id: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 bg-white"
                      >
                        {zones.map((z) => (
                          <option key={z.id} value={z.id}>
                            {z.name} ({z.enabled ? "Activa" : "Deshabilitada"})
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Código interno
                      </label>
                      <input
                        type="text"
                        required
                        value={editingMethod.code}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            code: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono text-slate-900"
                      />
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nombre visible para el cliente
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMethod.name}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          name: e.target.value,
                        })
                      }
                      placeholder="Ej. Envío a España peninsular"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Conector / Proveedor modular
                    </label>
                    <select
                      value={editingMethod.provider_code}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          provider_code: e.target.value as ShippingProviderCode,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 bg-white"
                    >
                      {(
                        Object.keys(
                          SHIPPING_PROVIDER_LABELS
                        ) as ShippingProviderCode[]
                      ).map((code) => (
                        <option key={code} value={code}>
                          {SHIPPING_PROVIDER_LABELS[code]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Tarifa base (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={editingMethod.priceEur}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          priceEur: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Gratis desde (€)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={editingMethod.freeThresholdEur}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          freeThresholdEur: e.target.value,
                        })
                      }
                      placeholder="Vacío = sin envío gratis"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Plazo estimado
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMethod.estimated_days_label}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          estimated_days_label: e.target.value,
                        })
                      }
                      placeholder="2-5 días laborables"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                    />
                  </div>
                </div>

                {editingMethod.type === "pickup" ? (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Dirección de la tienda de recogida (Bilbao)
                    </label>
                    <input
                      type="text"
                      required
                      value={editingMethod.store_address}
                      onChange={(e) =>
                        setEditingMethod({
                          ...editingMethod,
                          store_address: e.target.value,
                        })
                      }
                      placeholder="Switch Skate Shop Bilbao — Casco Viejo, 48005 Bilbao"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900"
                    />
                  </div>
                ) : null}

                {/* Bulky Items Rules */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
                  <div className="text-xs font-display font-bold uppercase text-[#181F26]">
                    Reglas para Productos Voluminosos
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={editingMethod.allow_bulky}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            allow_bulky: e.target.checked,
                          })
                        }
                      />
                      <span>Permitir productos voluminosos</span>
                    </label>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Suplemento método por pedido voluminoso (€)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={!editingMethod.allow_bulky}
                        value={editingMethod.bulkySurchargeEur}
                        onChange={(e) =>
                          setEditingMethod({
                            ...editingMethod,
                            bulkySurchargeEur: e.target.value,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 disabled:opacity-50"
                      />
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingMethod.enabled}
                    onChange={(e) =>
                      setEditingMethod({
                        ...editingMethod,
                        enabled: e.target.checked,
                      })
                    }
                  />
                  <span>Método activo en el checkout</span>
                </label>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setEditingMethod(null)}
                    className="px-5 py-2.5 rounded-full border border-slate-200 text-xs font-bold text-slate-600"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 rounded-full bg-brand-mint hover:bg-brand-mintHover text-[#0F172A] font-display font-black text-xs uppercase tracking-wider"
                  >
                    {saving ? "Guardando..." : "Guardar Método"}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
