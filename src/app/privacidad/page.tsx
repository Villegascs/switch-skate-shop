import React from "react";

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen bg-white text-[#111111]">
      <section className="relative bg-gradient-to-b from-[#0A0A0A] to-[#171717] text-white pt-28 pb-14 px-5 sm:px-8 overflow-hidden">
        <div className="hero-grain absolute inset-0 opacity-20 pointer-events-none" />
        <div className="relative max-w-4xl mx-auto">
          <span className="inline-block px-3.5 py-1 rounded-full bg-white text-[#111111] font-display font-extrabold text-[10px] uppercase tracking-widest">
            INFORMACIÓN LEGAL · BILBAO
          </span>
          <h1 className="font-display font-black text-3xl sm:text-4xl uppercase mt-3">
            Política de Privacidad
          </h1>
          <p className="text-sm text-neutral-300 mt-2">
            Switch Skate Shop Bilbao · Calle Esperanza · Protección de datos y
            cuentas de clientes
          </p>
        </div>
      </section>

      <section className="max-w-4xl mx-auto px-5 sm:px-8 py-14 space-y-6 text-sm text-neutral-600 leading-relaxed">
        <div>
          <h2 className="font-display font-bold text-base uppercase text-[#111111] mb-2">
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
          <h2 className="font-display font-bold text-base uppercase text-[#111111] mb-2">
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
          <h2 className="font-display font-bold text-base uppercase text-[#111111] mb-2">
            3. Seguridad y contacto
          </h2>
          <p>
            No vendemos ni compartimos tus datos personales con terceros ajenos
            al procesamiento de tu pago y envío. Para solicitar la modificación
            o eliminación de tus datos, escríbenos a{" "}
            <strong className="text-[#111111]">
              webswitchskateshop@gmail.com
            </strong>{" "}
            o en nuestra tienda de Calle Esperanza, Bilbao (617 663 599).
          </p>
        </div>
      </section>
    </div>
  );
}
