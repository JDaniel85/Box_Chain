import * as anchor from "@coral-xyz/anchor";
import BN from "bn.js";
import assert from "assert";
import * as web3 from "@solana/web3.js";
import type { TorneosBox } from "../target/types/torneos_box";

describe("BoxChain", () => {
  // Configure the client to use the local cluster
  anchor.setProvider(anchor.AnchorProvider.env());

  const program = anchor.workspace.TorneosBox as anchor.Program<TorneosBox>;
  
  const boxeadorRojoKp = new web3.Keypair();
  const boxeadorAzulKp = new web3.Keypair();
  const torneoKp = new web3.Keypair();
  const peleaKp = new web3.Keypair();

  // ── BOXEADORES ────────────────────────────────────────────────────────────

  it("Registra un boxeador correctamente", async () => {
    const tx = await program.methods
      .registrarBoxeador("Miguel Cotto", new BN(147), { welter: {} })
      .accounts({
        boxeador: boxeadorRojoKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([boxeadorRojoKp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const boxeador = await program.account.boxeador.fetch(
      boxeadorRojoKp.publicKey
    );
    assert.equal(boxeador.nombre, "Miguel Cotto");
    assert(boxeador.peso.eq(new BN(147)));
    assert.equal(boxeador.victorias, 0);
    assert.equal(boxeador.derrotas, 0);
    assert.equal(boxeador.empates, 0);
    assert.equal(boxeador.activo, true);
    assert.equal(
      boxeador.propietario.toBase58(),
      program.provider.publicKey.toBase58()
    );
  });

  it("Registra el boxeador azul correctamente", async () => {
    const tx = await program.methods
      .registrarBoxeador("Saul Canelo", new BN(147), { welter: {} })
      .accounts({
        boxeador: boxeadorAzulKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([boxeadorAzulKp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const boxeador = await program.account.boxeador.fetch(
      boxeadorAzulKp.publicKey
    );
    assert.equal(boxeador.nombre, "Saul Canelo");
    assert.equal(boxeador.activo, true);
  });

  it("Falla al registrar boxeador con nombre vacío", async () => {
    const otroKp = new web3.Keypair();
    try {
      await program.methods
        .registrarBoxeador("", new BN(147), { welter: {} })
        .accounts({
          boxeador: otroKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([otroKp])
        .rpc();
      assert.fail("Debió fallar con nombre vacío");
    } catch (err) {
      assert.ok(err.message.includes("NombreVacio"));
    }
  });

  it("Falla al registrar boxeador con peso cero", async () => {
    const otroKp = new web3.Keypair();
    try {
      await program.methods
        .registrarBoxeador("Test", new BN(0), { welter: {} })
        .accounts({
          boxeador: otroKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([otroKp])
        .rpc();
      assert.fail("Debió fallar con peso cero");
    } catch (err) {
      assert.ok(err.message.includes("PesoInvalido"));
    }
  });

  it("Toggle desactiva y reactiva un boxeador", async () => {
    // Desactivar
    const tx1 = await program.methods
      .toggleBoxeador()
      .accounts({
        boxeador: boxeadorRojoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx1);

    let boxeador = await program.account.boxeador.fetch(
      boxeadorRojoKp.publicKey
    );
    assert.equal(boxeador.activo, false);

    // Reactivar
    const tx2 = await program.methods
      .toggleBoxeador()
      .accounts({
        boxeador: boxeadorRojoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx2);

    boxeador = await program.account.boxeador.fetch(
      boxeadorRojoKp.publicKey
    );
    assert.equal(boxeador.activo, true);
  });

  // ── TORNEO ────────────────────────────────────────────────────────────────

  it("Crea un torneo correctamente", async () => {
    const tx = await program.methods
      .crearTorneo("Copa Solana 2025", "Ciudad de México", { welter: {} })
      .accounts({
        torneo: torneoKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([torneoKp])
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const torneo = await program.account.torneo.fetch(torneoKp.publicKey);
    assert.equal(torneo.nombre, "Copa Solana 2025");
    assert.equal(torneo.sede, "Ciudad de México");
    assert.equal(torneo.activo, true);
  });

  it("Falla al crear torneo con sede vacía", async () => {
    const otroKp = new web3.Keypair();
    try {
      await program.methods
        .crearTorneo("Copa Test", "", { welter: {} })
        .accounts({
          torneo: otroKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([otroKp])
        .rpc();
      assert.fail("Debió fallar con sede vacía");
    } catch (err) {
      assert.ok(err.message.includes("SedeVacia"));
    }
  });

  // ── PELEA ─────────────────────────────────────────────────────────────────

  it("Registra una pelea correctamente", async () => {
    const tx = await program.methods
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
    await program.provider.connection.confirmTransaction(tx);

    const pelea = await program.account.pelea.fetch(peleaKp.publicKey);
    assert.equal(
      pelea.boxeadorRojo.toBase58(),
      boxeadorRojoKp.publicKey.toBase58()
    );
    assert.equal(
      pelea.boxeadorAzul.toBase58(),
      boxeadorAzulKp.publicKey.toBase58()
    );
    assert.deepEqual(pelea.resultado, { pendiente: {} });
  });

  it("Falla al registrar pelea en torneo finalizado", async () => {
    const torneoTempKp = new web3.Keypair();
    await program.methods
      .crearTorneo("Torneo Temp", "Monterrey", { welter: {} })
      .accounts({
        torneo: torneoTempKp.publicKey,
        usuario: program.provider.publicKey,
        systemProgram: web3.SystemProgram.programId,
      })
      .signers([torneoTempKp])
      .rpc();

    await program.methods
      .finalizarTorneo()
      .accounts({
        torneo: torneoTempKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();

    const peleaTempKp = new web3.Keypair();
    try {
      await program.methods
        .registrarPelea()
        .accounts({
          pelea: peleaTempKp.publicKey,
          boxeadorRojo: boxeadorRojoKp.publicKey,
          boxeadorAzul: boxeadorAzulKp.publicKey,
          torneo: torneoTempKp.publicKey,
          usuario: program.provider.publicKey,
          systemProgram: web3.SystemProgram.programId,
        })
        .signers([peleaTempKp])
        .rpc();
      assert.fail("Debió fallar con torneo finalizado");
    } catch (err) {
      assert.ok(err.message.includes("TorneoYaFinalizado"));
    }
  });

  // ── RESULTADO ─────────────────────────────────────────────────────────────

  it("Registra resultado y actualiza récords correctamente", async () => {
    const tx = await program.methods
      .registrarResultado({ rojoGana: {} })
      .accounts({
        pelea: peleaKp.publicKey,
        boxeadorRojo: boxeadorRojoKp.publicKey,
        boxeadorAzul: boxeadorAzulKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const rojo = await program.account.boxeador.fetch(
      boxeadorRojoKp.publicKey
    );
    const azul = await program.account.boxeador.fetch(
      boxeadorAzulKp.publicKey
    );
    const pelea = await program.account.pelea.fetch(peleaKp.publicKey);

    assert.equal(rojo.victorias, 1);
    assert.equal(rojo.derrotas, 0);
    assert.equal(azul.victorias, 0);
    assert.equal(azul.derrotas, 1);
    assert.deepEqual(pelea.resultado, { rojoGana: {} });
  });

  it("Falla al registrar resultado en pelea ya finalizada", async () => {
    try {
      await program.methods
        .registrarResultado({ azulGana: {} })
        .accounts({
          pelea: peleaKp.publicKey,
          boxeadorRojo: boxeadorRojoKp.publicKey,
          boxeadorAzul: boxeadorAzulKp.publicKey,
          propietario: program.provider.publicKey,
        })
        .rpc();
      assert.fail("Debió fallar con pelea ya finalizada");
    } catch (err) {
      assert.ok(err.message.includes("PeleaYaFinalizada"));
    }
  });

  // ── FINALIZAR TORNEO ──────────────────────────────────────────────────────

  it("Finaliza el torneo correctamente", async () => {
    const tx = await program.methods
      .finalizarTorneo()
      .accounts({
        torneo: torneoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const torneo = await program.account.torneo.fetch(torneoKp.publicKey);
    assert.equal(torneo.activo, false);
  });

  it("Falla al finalizar torneo ya finalizado", async () => {
    try {
      await program.methods
        .finalizarTorneo()
        .accounts({
          torneo: torneoKp.publicKey,
          propietario: program.provider.publicKey,
        })
        .rpc();
      assert.fail("Debió fallar con torneo ya finalizado");
    } catch (err) {
      assert.ok(err.message.includes("TorneoYaFinalizado"));
    }
  });

  // ── DELETE ────────────────────────────────────────────────────────────────

  it("Elimina la pelea y cierra la cuenta", async () => {
    const tx = await program.methods
      .eliminarPelea()
      .accounts({
        pelea: peleaKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const cuenta = await program.provider.connection.getAccountInfo(peleaKp.publicKey);
    assert.equal(cuenta, null);
  });

  it("Elimina los boxeadores y cierra las cuentas", async () => {
    const tx1 = await program.methods
      .eliminarBoxeador()
      .accounts({
        boxeador: boxeadorRojoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx1);

    const tx2 = await program.methods
      .eliminarBoxeador()
      .accounts({
        boxeador: boxeadorAzulKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx2);

    const cuentaRojo = await program.provider.connection.getAccountInfo(
      boxeadorRojoKp.publicKey
    );
    const cuentaAzul = await program.provider.connection.getAccountInfo(
      boxeadorAzulKp.publicKey
    );
    assert.equal(cuentaRojo, null);
    assert.equal(cuentaAzul, null);
  });

  it("Elimina el torneo y cierra la cuenta", async () => {
    const tx = await program.methods
      .eliminarTorneo()
      .accounts({
        torneo: torneoKp.publicKey,
        propietario: program.provider.publicKey,
      })
      .rpc();
    await program.provider.connection.confirmTransaction(tx);

    const cuenta = await program.provider.connection.getAccountInfo(torneoKp.publicKey);
    assert.equal(cuenta, null);
  });
});
