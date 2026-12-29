import React from "react";

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-white">
      <section className="relative bg-gradient-to-r from-[#134370] to-[#1D5E9A] text-white pt-28 pb-14 px-5 sm:px-8 overflow-hidden">
        <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
        <div className="relative max-w-4xl mx-auto">
          <span className="inline-block px-3 py-1 rounded-full bg-brand-mint text-[#0F172A] font-display font-extrabold text-[10px] uppercase tracking-widest">
            INFORMACIÓN LEGAL
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl uppercase mt-3">
            Política de Privacidad
          </h1>
          <p className="text-sm text-sky-100 mt-2">
            Switch Skate Shop · Protección de datos y cuentas de clientes
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-14 space-y-6 text-sm text-slate-600 leading-relaxed">
        <div>
          <h2 className="font-display font-bold text-base uppercase text-[#181F26] mb-2">
            1. Datos que recopilamos
          </h2>
          <p>
            En Switch Skate Shop recopilamos únicamente los datos necesarios para
            procesar tus pedidos y gestionar tu cuenta (nombre, correo
            electrónico —incluyendo cuando inicias sesión con Google OAuth— y
            dirección o teléfono de entrega cuando realizas una compra).
          </p>
        </div>

        <div>
          <h2 className="font-display font-bold text-base uppercase text-[#181F26] mb-2">
            2. Uso de la información
          </h2>
          <p>
            Utilizamos tus datos exclusivamente para confirmar y enviar tus
            órdenes, remitirte el recibo automatizado de compra a tu correo
            electrónico y, si aceptaste comunicaciones promocionales, enviarte
            novedades y descuentos exclusivos de Switch Skate Shop.
          </p>
        </div>

        <div>
          <h2 className="font-display font-bold text-base uppercase text-[#181F26] mb-2">
            3. Seguridad y contacto
          </h2>
          <p>
            No vendemos ni compartimos tus datos personales con terceros ajenos
            al procesamiento de tu pago y envío. Para solicitar la modificación
            o eliminación de tus datos, escríbenos a{" "}
            <strong>webswitchskateshop@gmail.com</strong>.
          </p>
        </div>
      </section>
    </div>
  );
}
