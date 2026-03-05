import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";
import * as web3 from "@solana/web3.js";
import type { TorneosBox } from "../target/types/torneos_box";

// Configure the client to use the local cluster
anchor.setProvider(anchor.AnchorProvider.env());

const program = anchor.workspace.TorneosBox as anchor.Program<TorneosBox>;

async function runBoxChain() {
  console.log("🥊 Iniciando BoxChain...");

  // Keypairs para las cuentas
  const boxeadorRojoKp = new web3.Keypair();
  const boxeadorAzulKp = new web3.Keypair();
  const torneoKp = new web3.Keypair();
  const peleaKp = new web3.Keypair();

  try {
    // ── REGISTRAR BOXEADORES ────────────────────────────────────────────────
    console.log("\n🥊 Registrando boxeador rojo: Miguel Cotto...");
    const txRojo = await program.methods
      .registrarBoxeador("Miguel Cotto", new BN(147), { welter: {} })
      .accounts({
        boxeador: boxeadorRojoKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([boxeadorRojoKp])
      .rpc();
    await program.provider.connection.confirmTransaction(txRojo);
    console.log("✅ Boxeador rojo registrado!");

    console.log("\n🥊 Registrando boxeador azul: Saul Canelo...");
    const txAzul = await program.methods
      .registrarBoxeador("Saul Canelo", new BN(147), { welter: {} })
      .accounts({
        boxeador: boxeadorAzulKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([boxeadorAzulKp])
      .rpc();
    await program.provider.connection.confirmTransaction(txAzul);
    console.log("✅ Boxeador azul registrado!");

    // ── READ BOXEADORES ─────────────────────────────────────────────────────
    const rojo = await program.account.boxeador.fetch(boxeadorRojoKp.publicKey);
    const azul = await program.account.boxeador.fetch(boxeadorAzulKp.publicKey);
    console.log("\n📋 Boxeadores registrados:");
    console.log(`  🔴 ${rojo.nombre} | Peso: ${rojo.peso} | V:${rojo.victorias} D:${rojo.derrotas} E:${rojo.empates}`);
    console.log(`  🔵 ${azul.nombre} | Peso: ${azul.peso} | V:${azul.victorias} D:${azul.derrotas} E:${azul.empates}`);

    // ── CREAR TORNEO ────────────────────────────────────────────────────────
    console.log("\n🏆 Creando torneo...");
    const txTorneo = await program.methods
      .crearTorneo("Copa Solana 2025", "Ciudad de México", { welter: {} })
      .accounts({
        torneo: torneoKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([torneoKp])
      .rpc();
    await program.provider.connection.confirmTransaction(txTorneo);

    const torneo = await program.account.torneo.fetch(torneoKp.publicKey);
    console.log(`✅ Torneo creado: ${torneo.nombre} en ${torneo.sede}`);

    // ── REGISTRAR PELEA ─────────────────────────────────────────────────────
    console.log("\n⚔️ Registrando pelea...");
    const txPelea = await program.methods
      .registrarPelea()
      .accounts({
        pelea: peleaKp.publicKey,
        boxeadorRojo: boxeadorRojoKp.publicKey,
        boxeadorAzul: boxeadorAzulKp.publicKey,
        torneo: torneoKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([peleaKp])
      .rpc();
    await program.provider.connection.confirmTransaction(txPelea);
    console.log("✅ Pelea registrada!");

    // ── REGISTRAR RESULTADO ─────────────────────────────────────────────────
    console.log("\n🏅 Registrando resultado: Rojo gana...");
    const txResultado = await program.methods
      .registrarResultado({ rojoGana: {} })
      .accounts({
        pelea: peleaKp.publicKey,
        boxeadorRojo: boxeadorRojoKp.publicKey,
        boxeadorAzul: boxeadorAzulKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(txResultado);
    console.log("✅ Resultado registrado!");

    // ── READ FINAL ──────────────────────────────────────────────────────────
    const rojoFinal = await program.account.boxeador.fetch(boxeadorRojoKp.publicKey);
    const azulFinal = await program.account.boxeador.fetch(boxeadorAzulKp.publicKey);
    const pelea = await program.account.pelea.fetch(peleaKp.publicKey);

    console.log("\n📊 Récords actualizados:");
    console.log(`  🔴 ${rojoFinal.nombre} | V:${rojoFinal.victorias} D:${rojoFinal.derrotas} E:${rojoFinal.empates}`);
    console.log(`  🔵 ${azulFinal.nombre} | V:${azulFinal.victorias} D:${azulFinal.derrotas} E:${azulFinal.empates}`);
    console.log(`  ⚔️  Resultado: ${JSON.stringify(pelea.resultado)}`);

    // ── FINALIZAR TORNEO ────────────────────────────────────────────────────
    console.log("\n🏁 Finalizando torneo...");
    const txFinalizar = await program.methods
      .finalizarTorneo()
      .accounts({
        torneo: torneoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(txFinalizar);

    const torneoFinal = await program.account.torneo.fetch(torneoKp.publicKey);
    console.log(`✅ Torneo finalizado. Activo: ${torneoFinal.activo}`);

    // ── DELETE ──────────────────────────────────────────────────────────────
    console.log("\n🗑️ Limpiando cuentas...");
    
    const txDelPelea = await program.methods
      .eliminarPelea()
      .accounts({ pelea: peleaKp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(txDelPelea);

    const txDelRojo = await program.methods
      .eliminarBoxeador()
      .accounts({ boxeador: boxeadorRojoKp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(txDelRojo);

    const txDelAzul = await program.methods
      .eliminarBoxeador()
      .accounts({ boxeador: boxeadorAzulKp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(txDelAzul);

    const txDelTorneo = await program.methods
      .eliminarTorneo()
      .accounts({ torneo: torneoKp.publicKey, propietario: program.provider.publicKey })
      .rpc();
    await program.provider.connection.confirmTransaction(txDelTorneo);

    console.log("✅ Todas las cuentas cerradas y SOL devuelto.");

  } catch (error) {
    console.error("❌ Error:", error);
  }
}

runBoxChain();