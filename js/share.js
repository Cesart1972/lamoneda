/* =====================================================
   HACEMOS QUE ABRA EL MODAL DE COMPARTIR
   ===================================================== */

const btnCompartir = document.getElementById("btnCompartir");
const modalCompartir = document.getElementById("modalCompartir");
const cerrarCompartir = document.getElementById("cerrarCompartir");
const qrCompartir = document.getElementById("qrCompartir");
const btnCopiarLink = document.getElementById("btnCopiarLink");

const urlPWA = window.location.href;

// Abrimos el modal

btnCompartir.addEventListener("click", () => {

  modalCompartir.classList.add("activo");

  // Evitamos generar el QR varias veces
  if (!qrCompartir.hasChildNodes()) {

      new QRCode(qrCompartir, {
          text: urlPWA,
          width: 180,
          height: 180
      });

  }

});


// Cerramos el modal

cerrarCompartir.addEventListener("click", () => {
  modalCompartir.classList.remove("activo");
});

// Y también podemos permitir cerrar el modal tocando fuera

modalCompartir.addEventListener("click", (e) => {

  if (e.target === modalCompartir) {
      modalCompartir.classList.remove("activo");
  }

});

// El botón "Link para compartir"

btnCopiarLink.addEventListener("click", async () => {

  try {

      await navigator.clipboard.writeText(urlPWA);

      mostrarToast("¡Enlace copiado, listo para compartir!");

      modalCompartir.classList.remove("activo");

      setTimeout(() => {

          const mensaje = encodeURIComponent(
              textoCliente(CLIENTE.mensajes.compartir, { link: urlPWA })
          );

          window.open(
              `https://wa.me/?text=${mensaje}`,
              "_blank"
          );

      }, 700);

  } catch (error) {

      console.error("No se pudo copiar el enlace:", error);

      alert("No se pudo copiar el enlace.");

  }

});

// Mensaje de alerta de enlace copiado y listo para compartir

function mostrarToast(mensaje) {

  const toast = document.getElementById("toastCompartir");

  toast.textContent = mensaje;
  toast.classList.add("mostrar");

  setTimeout(() => {
      toast.classList.remove("mostrar");
  }, 1500);

}

// QR de compartir PWA

let modalSeAbrePorQR = false;

// Y podemos detectar cuando la PWA deja de estar visible

document.addEventListener("visibilitychange", () => {

  if (document.visibilityState === "hidden") {

      if (modalCompartir.classList.contains("activo")) {
          modalSeAbrePorQR = true;
      }

  }

});

// Cuando vuelve a estar visible

document.addEventListener("visibilitychange", () => {

  if (
      document.visibilityState === "visible" &&
      modalSeAbrePorQR
  ) {

      modalCompartir.classList.remove("activo");

      modalSeAbrePorQR = false;
  }

});


/* =====================================================
   DATOS PARA TRANSFERIR (v9.9)
   Abajo de todo en el modal Compartir. El alias va grande
   para que Mercado Pago lo lea con la cámara.
   Datos: cliente/config.js → pedido (alias, titular, cbu, qrCobro)
   Mensaje: cliente/config.js → mensajes.compartirAlias
   ===================================================== */

(function datosTransferencia() {

  const caja = document.getElementById("datosTransferencia");
  const pago = CLIENTE.pedido || {};

  if (!caja || !pago.alias) return;

  const nodo = (tag, clase, texto) => {
    const el = document.createElement(tag);
    if (clase) el.className = clase;
    if (texto != null) el.textContent = texto;
    return el;
  };

  const copiar = async (texto, aviso) => {
    try {
      await navigator.clipboard.writeText(texto);
      mostrarToast(aviso);
    } catch (error) {
      // Si el navegador no deja copiar, igual queda a la vista para leerlo
      console.error("No se pudo copiar:", error);
    }
  };

  const fila = (titulo, valor, aviso) => {
    const f = nodo("div", "dt-fila");
    f.appendChild(nodo("span", "dt-etiqueta", titulo));
    f.appendChild(nodo("b", "dt-valor", valor));
    if (aviso) {
      const b = nodo("button", "dt-copiar", "Copiar");
      b.type = "button";
      b.onclick = () => copiar(valor, aviso);
      f.appendChild(b);
    }
    return f;
  };

  caja.appendChild(nodo("hr", "dt-divisor"));
  caja.appendChild(nodo("h3", null, "Datos para transferir"));

  const alias = nodo("div", "dt-alias");
  alias.appendChild(nodo("span", null, "Alias"));
  alias.appendChild(nodo("strong", null, pago.alias));
  caja.appendChild(alias);

  caja.appendChild(nodo("p", "dt-ayuda", "En Mercado Pago, al poner el alias tocá la cámara y apuntá acá."));

  const btnAlias = nodo("button", "dt-copiar-alias", "Copiar alias");
  btnAlias.type = "button";
  btnAlias.onclick = () => copiar(pago.alias, "¡Alias copiado!");
  caja.appendChild(btnAlias);

  if (pago.titular) caja.appendChild(fila("Titular", pago.titular));
  if (pago.cbu) caja.appendChild(fila("CBU/CVU", pago.cbu, "¡CBU copiado!"));

  if (pago.qrCobro) {
    const qr = nodo("img", "dt-qr");
    qr.src = pago.qrCobro;
    qr.alt = "QR para pagar";
    qr.onerror = () => { qr.remove(); ayudaQr.remove(); };
    caja.appendChild(qr);
    var ayudaQr = caja.appendChild(nodo("p", "dt-ayuda", "O escaneá el QR con la app de tu banco o billetera."));
  }

  const plantilla = CLIENTE.mensajes?.compartirAlias ||
    "Te paso los datos para transferir 👇\nAlias: *{alias}*\nA nombre de: {titular}{cbu}";
  const mensaje = textoCliente(plantilla, {
    alias: pago.alias,
    titular: pago.titular || "",
    cbu: pago.cbu ? `\nCBU/CVU: ${pago.cbu}` : ""
  });

  const wa = nodo("a", "btn-link-compartir dt-whatsapp", "Compartir alias por WhatsApp");
  wa.href = `https://wa.me/?text=${encodeURIComponent(mensaje)}`;
  wa.target = "_blank";
  wa.rel = "noopener";
  caja.appendChild(wa);

  caja.hidden = false;

})();
