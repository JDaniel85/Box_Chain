use anchor_lang::prelude::*;

declare_id!("Y8taskgtPQBMgae1VkfQryjDPYgcK6futBx97Hm39hk");

#[program]
pub mod torneos_box {
    use super::*;

    // ── BOXEADOR ────────────────────────────────────────────────────────────

    pub fn registrar_boxeador(
        ctx: Context<RegistrarBoxeador>,
        nombre: String,
        peso: u64,
        categoria: Categoria,
    ) -> Result<()> {
        require!(!nombre.is_empty(), Errores::NombreVacio);
        require!(nombre.len() <= 50, Errores::NombreMuyLargo);
        require!(peso > 0, Errores::PesoInvalido);

        let boxeador = &mut ctx.accounts.boxeador;
        boxeador.nombre = nombre;
        boxeador.peso = peso;
        boxeador.categoria = categoria;
        boxeador.victorias = 0;
        boxeador.derrotas = 0;
        boxeador.empates = 0;
        boxeador.activo = true;
        boxeador.propietario = *ctx.accounts.usuario.key;
        Ok(())
    }

    pub fn toggle_boxeador(ctx: Context<ModificarBoxeador>) -> Result<()> {
        let boxeador = &mut ctx.accounts.boxeador;
        boxeador.activo = !boxeador.activo;
        Ok(())
    }

    pub fn eliminar_boxeador(_ctx: Context<EliminarBoxeador>) -> Result<()> {
        Ok(())
    }

    // ── TORNEO ──────────────────────────────────────────────────────────────

    pub fn crear_torneo(
        ctx: Context<CrearTorneo>,
        nombre: String,
        sede: String,
        categoria: Categoria,
    ) -> Result<()> {
        require!(!nombre.is_empty(), Errores::NombreVacio);
        require!(nombre.len() <= 50, Errores::NombreMuyLargo);
        require!(!sede.is_empty(), Errores::SedeVacia);

        let torneo = &mut ctx.accounts.torneo;
        torneo.nombre = nombre;
        torneo.sede = sede;
        torneo.categoria = categoria;
        torneo.activo = true;
        torneo.propietario = *ctx.accounts.usuario.key;
        Ok(())
    }

    pub fn finalizar_torneo(ctx: Context<ModificarTorneo>) -> Result<()> {
        let torneo = &mut ctx.accounts.torneo;
        require!(torneo.activo, Errores::TorneoYaFinalizado);
        torneo.activo = false;
        Ok(())
    }

    pub fn eliminar_torneo(_ctx: Context<EliminarTorneo>) -> Result<()> {
        Ok(())
    }

    // ── PELEA ───────────────────────────────────────────────────────────────

    pub fn registrar_pelea(
        ctx: Context<RegistrarPelea>,
    ) -> Result<()> {
        require!(ctx.accounts.torneo.activo, Errores::TorneoYaFinalizado);
        require!(ctx.accounts.boxeador_rojo.activo, Errores::BoxeadorInactivo);
        require!(ctx.accounts.boxeador_azul.activo, Errores::BoxeadorInactivo);
        require!(
            ctx.accounts.boxeador_rojo.categoria == ctx.accounts.boxeador_azul.categoria,
            Errores::CategoriasDistintas
        );

        let pelea = &mut ctx.accounts.pelea;
        pelea.boxeador_rojo = ctx.accounts.boxeador_rojo.key();
        pelea.boxeador_azul = ctx.accounts.boxeador_azul.key();
        pelea.torneo = ctx.accounts.torneo.key();
        pelea.resultado = Resultado::Pendiente;
        pelea.propietario = *ctx.accounts.usuario.key;
        Ok(())
    }

    pub fn registrar_resultado(
        ctx: Context<RegistrarResultado>,
        resultado: Resultado,
    ) -> Result<()> {
        require!(
            ctx.accounts.pelea.resultado == Resultado::Pendiente,
            Errores::PeleaYaFinalizada
        );
        require!(
            resultado != Resultado::Pendiente,
            Errores::ResultadoInvalido
        );

        // Actualizar récord de boxeadores
        match resultado {
            Resultado::RojoGana => {
                ctx.accounts.boxeador_rojo.victorias += 1;
                ctx.accounts.boxeador_azul.derrotas += 1;
            }
            Resultado::AzulGana => {
                ctx.accounts.boxeador_azul.victorias += 1;
                ctx.accounts.boxeador_rojo.derrotas += 1;
            }
            Resultado::Empate => {
                ctx.accounts.boxeador_rojo.empates += 1;
                ctx.accounts.boxeador_azul.empates += 1;
            }
            Resultado::Pendiente => {}
        }

        ctx.accounts.pelea.resultado = resultado;
        Ok(())
    }

    pub fn eliminar_pelea(_ctx: Context<EliminarPelea>) -> Result<()> {
        Ok(())
    }
}

// ── ENUMS ────────────────────────────────────────────────────────────────────

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, InitSpace)]
pub enum Categoria {
    Minimosca,
    Mosca,
    Gallo,
    Pluma,
    Ligero,
    Superligero,
    Welter,
    Superwelter,
    Mediano,
    Pesado,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq, InitSpace)]
pub enum Resultado {
    Pendiente,
    RojoGana,
    AzulGana,
    Empate,
}

// ── STRUCTS ──────────────────────────────────────────────────────────────────

#[account]
#[derive(InitSpace)]
pub struct Boxeador {
    #[max_len(50)]
    pub nombre: String,
    pub peso: u64,
    pub categoria: Categoria,
    pub victorias: u32,
    pub derrotas: u32,
    pub empates: u32,
    pub activo: bool,
    pub propietario: Pubkey,
}

#[account]
#[derive(InitSpace)]
pub struct Torneo {
    #[max_len(50)]
    pub nombre: String,
    #[max_len(50)]
    pub sede: String,
    pub categoria: Categoria,
    pub activo: bool,
    pub propietario: Pubkey,
}

#[account]
#[derive(InitSpace)]
pub struct Pelea {
    pub boxeador_rojo: Pubkey,
    pub boxeador_azul: Pubkey,
    pub torneo: Pubkey,
    pub resultado: Resultado,
    pub propietario: Pubkey,
}

// ── CONTEXTOS ────────────────────────────────────────────────────────────────

#[derive(Accounts)]
pub struct RegistrarBoxeador<'info> {
    #[account(
        init,
        payer = usuario,
        space = Boxeador::INIT_SPACE + 8
    )]
    pub boxeador: Account<'info, Boxeador>,
    #[account(mut)]
    pub usuario: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ModificarBoxeador<'info> {
    #[account(mut, has_one = propietario)]
    pub boxeador: Account<'info, Boxeador>,
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct EliminarBoxeador<'info> {
    #[account(mut, has_one = propietario, close = propietario)]
    pub boxeador: Account<'info, Boxeador>,
    #[account(mut)]
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct CrearTorneo<'info> {
    #[account(
        init,
        payer = usuario,
        space = Torneo::INIT_SPACE + 8
    )]
    pub torneo: Account<'info, Torneo>,
    #[account(mut)]
    pub usuario: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ModificarTorneo<'info> {
    #[account(mut, has_one = propietario)]
    pub torneo: Account<'info, Torneo>,
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct EliminarTorneo<'info> {
    #[account(mut, has_one = propietario, close = propietario)]
    pub torneo: Account<'info, Torneo>,
    #[account(mut)]
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct RegistrarPelea<'info> {
    #[account(
        init,
        payer = usuario,
        space = Pelea::INIT_SPACE + 8
    )]
    pub pelea: Account<'info, Pelea>,
    pub boxeador_rojo: Account<'info, Boxeador>,
    pub boxeador_azul: Account<'info, Boxeador>,
    pub torneo: Account<'info, Torneo>,
    #[account(mut)]
    pub usuario: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct RegistrarResultado<'info> {
    #[account(mut, has_one = propietario)]
    pub pelea: Account<'info, Pelea>,
    #[account(mut)]
    pub boxeador_rojo: Account<'info, Boxeador>,
    #[account(mut)]
    pub boxeador_azul: Account<'info, Boxeador>,
    pub propietario: Signer<'info>,
}

#[derive(Accounts)]
pub struct EliminarPelea<'info> {
    #[account(mut, has_one = propietario, close = propietario)]
    pub pelea: Account<'info, Pelea>,
    #[account(mut)]
    pub propietario: Signer<'info>,
}

// ── ERRORES ──────────────────────────────────────────────────────────────────

#[error_code]
pub enum Errores {
    #[msg("El nombre no puede estar vacío.")]
    NombreVacio,
    #[msg("El nombre excede los 50 caracteres.")]
    NombreMuyLargo,
    #[msg("El peso debe ser mayor a cero.")]
    PesoInvalido,
    #[msg("La sede no puede estar vacía.")]
    SedeVacia,
    #[msg("El torneo ya fue finalizado.")]
    TorneoYaFinalizado,
    #[msg("El boxeador está inactivo.")]
    BoxeadorInactivo,
    #[msg("Los boxeadores deben ser de la misma categoría.")]
    CategoriasDistintas,
    #[msg("Esta pelea ya tiene un resultado registrado.")]
    PeleaYaFinalizada,
    #[msg("El resultado no puede ser Pendiente.")]
    ResultadoInvalido,
}