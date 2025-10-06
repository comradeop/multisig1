import React from "react";

/*
  IdentityGate is a placeholder for Privado ID JS-SDK integration.
  Replace the button handler with the actual Privado JS-SDK flow to request a proof.
  On success, call onVerified({ proof, details })
*/

export default function IdentityGate({ onVerified = () => {} }) {
  async function startPrivadoFlow() {
    // TODO: paste Privado SDK code here
    alert("Privado ID flow placeholder. Replace this with SDK code from docs.");
    // Example: onVerified({ subject: "0x...", claim: {...} });
  }

  return (
    <div>
      <p>Verify identity (Privado ID) to become an eligible signer.</p>
      <button onClick={startPrivadoFlow}>Verify with Privado</button>
    </div>
  );
}
