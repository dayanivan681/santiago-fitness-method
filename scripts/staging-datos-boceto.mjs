// Datos de uso del boceto en STAGING. Nunca en producción.
//
//   npm run staging:datos-boceto              ensayo: base local nueva, nada remoto
//   npm run staging:datos-boceto -- --aplicar respaldo + ensayo + escritura en santiago-staging
//
// Sólo escribe filas de los clientes `boceto-*`. Las clientas de QA
// (Lucía · QA aislado, Marina · QA staging) y el resto de la base no se tocan.
// Repetible: cada documento lleva el hash de su contenido; si no cambió no se
// reescribe, y lo que ya no toca (fechas que se quedaron atrás) se marca como
// eliminado para que los móviles sincronizados lo borren.
import { execFileSync } from "node:child_process";
import { createHash, randomBytes, randomUUID, pbkdf2Sync } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "rolldown";

const ID_STAGING = "747a9348-369c-462d-83ba-37ae9bdaad48";
const ID_PRODUCCION = "7cb38489-4054-45e9-94d9-aad9c9f533f5";
const NOMBRE_STAGING = "santiago-staging";
const ITERACIONES_DE_CLAVE = 100_000;
const CREDENCIALES =
  process.env.SFM_CREDENCIALES_BOCETO ??
  `${process.env.HOME}/Library/Application Support/Claude/side-session-notes/local_3e8be87a-46a4-4c23-908f-10b8d14a1f19/staging-credenciales.md`;

const aplicar = process.argv.includes("--aplicar");
if (process.argv.some((a) => /prod/i.test(a))) throw Error("Este programa no admite producción.");

// 1. La configuración tiene que apuntar a la base de staging, y sólo a ella.
const toml = await readFile("wrangler.toml", "utf8");
const preview = toml.split("[[env.preview.d1_databases]]")[1]?.split("[[")[0] ?? "";
if (!preview.includes(`database_id = "${ID_STAGING}"`) || !preview.includes(`database_name = "${NOMBRE_STAGING}"`))
  throw Error("wrangler.toml no apunta [env.preview] a santiago-staging (747a9348…). Abortado.");
if (preview.includes(ID_PRODUCCION)) throw Error("El entorno preview apunta a producción. Abortado.");

await mkdir(".qa-local", { recursive: true, mode: 0o700 });

function wrangler(args, { remoto }) {
  const salida = execFileSync(
    "npx",
    ["wrangler", "d1", "execute", remoto ? NOMBRE_STAGING : "sfm-local",
      ...(remoto ? ["--remote", "--config", "wrangler.toml", "--env", "preview"]
        : ["--local", "--config", "wrangler.local.toml", "--persist-to", ".qa-local/ensayo-boceto"]),
      "--json", "--yes", ...args],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 256 * 1024 * 1024 },
  );
  const inicio = salida.search(/\[\s*\{/);
  if (inicio < 0) throw Error("Wrangler no devolvió un resultado verificable.");
  return JSON.parse(salida.slice(inicio));
}
const consultar = (sql, opciones) => wrangler(["--command", sql], opciones)[0]?.results ?? [];

// 2. La base remota tiene que declararse staging antes de leer o escribir nada.
const entornoRemoto = consultar("SELECT nombre FROM entorno_sfm WHERE id=1", { remoto: true })[0]?.nombre;
if (entornoRemoto !== "staging") throw Error(`La base remota dice ser «${entornoRemoto}», no staging. Abortado.`);

// 3. Genera los datos con el código de la app y los valida con los esquemas del servidor.
await writeFile(".qa-local/boceto-entrada.ts",
  'export { generarDatosBoceto, PERSONAS, PREFIJO_BOCETO } from "../src/pruebas/datosBoceto";\nexport { esquemas } from "../shared/v2/contratos";\n');
await build({ input: resolve(".qa-local/boceto-entrada.ts"), output: { file: ".qa-local/boceto-generador.mjs", format: "esm" }, logLevel: "silent" });
const { generarDatosBoceto, PREFIJO_BOCETO, esquemas } = await import(pathToFileURL(".qa-local/boceto-generador.mjs").href + `?t=${Date.now()}`);
const clientes = generarDatosBoceto(new Date());
for (const c of clientes) for (const d of c.documentos) esquemas[d.tipo].parse(d.datos);

// 4. Contraseña de prueba de Alicia: se reutiliza si ya existe, fuera de git.
let clave = existsSync(CREDENCIALES) ? (await readFile(CREDENCIALES, "utf8")).match(/Contraseña: `([^`]+)`/)?.[1] : undefined;
const claveNueva = !clave;
clave ??= randomBytes(12).toString("base64url");

const literal = (v) => (v === null || v === undefined ? "NULL" : typeof v === "number" ? String(v) : "'" + String(v).replaceAll("'", "''") + "'");
const sha = (t) => createHash("sha256").update(t).digest("hex");
const ahora = Math.floor(Date.now() / 1000);

function sentencias(actuales) {
  const sql = [];
  const vigentes = new Set();
  for (const { persona, documentos } of clientes) {
    if (!persona.id.startsWith(PREFIJO_BOCETO)) throw Error("Id fuera del prefijo boceto-.");
    sql.push(`INSERT INTO clientes(id,nombre,creado_en,actualizado_en) VALUES(${literal(persona.id)},${literal(persona.nombre)},${ahora},${ahora}) ON CONFLICT(id) DO UPDATE SET nombre=excluded.nombre,activo=1,actualizado_en=${ahora};`);
    for (const d of documentos) {
      const json = JSON.stringify(d.datos);
      const clave_ = `${persona.id}|${d.tipo}|${d.id}`;
      vigentes.add(clave_);
      const previo = actuales.get(clave_);
      if (previo && !previo.eliminado && previo.hash === sha(json)) continue;
      sql.push(`INSERT INTO cambios(cliente_id,tipo,documento_id,revision,datos_json,eliminado,operacion_id,hash,actor,creado_en) VALUES(${literal(persona.id)},${literal(d.tipo)},${literal(d.id)},${(previo?.revision ?? 0) + 1},${literal(json)},0,${literal(randomUUID())},${literal(sha(json))},'boceto:staging',${Date.now()});`);
    }
    const correo = persona.email.toLowerCase();
    if (persona.conClave) {
      const sal = randomBytes(16).toString("hex");
      const hash = pbkdf2Sync(clave, Buffer.from(sal, "hex"), ITERACIONES_DE_CLAVE, 32, "sha256").toString("hex");
      sql.push(`INSERT INTO cuentas(cliente_id,email,clave_hash,clave_sal,clave_iteraciones,creada_en) VALUES(${literal(persona.id)},${literal(correo)},${literal(hash)},${literal(sal)},${ITERACIONES_DE_CLAVE},${ahora}) ON CONFLICT(cliente_id) DO UPDATE SET email=excluded.email,clave_hash=excluded.clave_hash,clave_sal=excluded.clave_sal,clave_iteraciones=excluded.clave_iteraciones;`);
    } else {
      sql.push(`INSERT INTO cuentas(cliente_id,email,creada_en) VALUES(${literal(persona.id)},${literal(correo)},${ahora}) ON CONFLICT(cliente_id) DO UPDATE SET email=excluded.email;`);
    }
    if (persona.pago === "sinSuscripcion") sql.push(`DELETE FROM suscripciones WHERE cliente_id=${literal(persona.id)};`);
    else {
      const gracia = persona.pago === "gracia";
      sql.push(`INSERT INTO suscripciones(cliente_id,stripe_customer_id,stripe_subscription_id,estado,periodo_fin,actualizado_en) VALUES(${literal(persona.id)},${literal(`cus_boceto_${persona.id.slice(7)}`)},${literal(`sub_boceto_${persona.id.slice(7)}`)},${literal(gracia ? "past_due" : "active")},${gracia ? ahora - 2 * 86400 : ahora + 20 * 86400},${ahora}) ON CONFLICT(cliente_id) DO UPDATE SET estado=excluded.estado,periodo_fin=excluded.periodo_fin,actualizado_en=${ahora};`);
    }
  }
  // Lo que ya no toca (p. ej. la semana que salió de las ocho) se borra por sincronización.
  for (const [clave_, previo] of actuales) {
    if (vigentes.has(clave_) || previo.eliminado) continue;
    const [cliente, tipo, id] = clave_.split("|");
    sql.push(`INSERT INTO cambios(cliente_id,tipo,documento_id,revision,datos_json,eliminado,operacion_id,hash,actor,creado_en) VALUES(${literal(cliente)},${literal(tipo)},${literal(id)},${previo.revision + 1},'null',1,${literal(randomUUID())},'eliminado','boceto:staging',${Date.now()});`);
  }
  return sql;
}

const LEER_ACTUALES = `SELECT c.cliente_id,c.tipo,c.documento_id,c.revision,c.eliminado,c.hash FROM cambios c
  WHERE c.cliente_id LIKE '${PREFIJO_BOCETO}%' AND c.revision=(SELECT MAX(v.revision) FROM cambios v WHERE v.cliente_id=c.cliente_id AND v.tipo=c.tipo AND v.documento_id=c.documento_id)`;
const aMapa = (filas) => new Map(filas.map((f) => [`${f.cliente_id}|${f.tipo}|${f.documento_id}`, { revision: f.revision, eliminado: Boolean(f.eliminado), hash: f.hash }]));

// 5. Ensayo: el mismo SQL contra una base local nueva con el esquema de las migraciones.
await rm(".qa-local/ensayo-boceto", { recursive: true, force: true });
const roles = (await readFile("migrations/0002_role_split.sql", "utf8")).split("-- Se crean sólo")[0];
await writeFile(".qa-local/boceto-roles.sql", roles, { mode: 0o600 });
for (const archivo of ["migrations/0001_acceso.sql", ".qa-local/boceto-roles.sql", "migrations/0008_coaching_cloud.sql",
  "migrations/0010_cuentas.sql", "migrations/0011_suscripciones.sql", "migrations/0014_cambios_por_tipo.sql"])
  wrangler(["--file", archivo], { remoto: false });
const actualesRemotos = aMapa(consultar(LEER_ACTUALES, { remoto: true }));
const sqlEnsayo = sentencias(new Map());
await writeFile(".qa-local/boceto-ensayo.sql", sqlEnsayo.join("\n"), { mode: 0o600 });
wrangler(["--file", ".qa-local/boceto-ensayo.sql"], { remoto: false });
const contarLocal = consultar(`SELECT tipo, COUNT(*) n FROM cambios WHERE cliente_id LIKE '${PREFIJO_BOCETO}%' GROUP BY tipo`, { remoto: false });
console.log("Ensayo local correcto:", Object.fromEntries(contarLocal.map((f) => [f.tipo, f.n])));

const resumen = clientes.map((c) => `${c.persona.nombre}: ${c.sesiones} sesiones, ${c.series} series`).join("; ");
console.log("Datos:", resumen);
if (!aplicar) {
  console.log("Ensayo terminado. Nada se escribió en staging. Usa --aplicar para escribir.");
  process.exit(0);
}

// 6. Respaldo completo de staging antes de escribir.
const marca = new Date().toISOString().replaceAll(/[:.]/g, "-");
execFileSync("npx", ["wrangler", "d1", "export", NOMBRE_STAGING, "--remote", "--config", "wrangler.toml", "--env", "preview",
  "--output", `.qa-local/respaldo-staging-${marca}.sql`], { stdio: ["ignore", "pipe", "pipe"] });
console.log(`Respaldo: .qa-local/respaldo-staging-${marca}.sql`);

// 7. Escritura en staging: sólo filas boceto-*.
const qaAntes = consultar(`SELECT COUNT(*) n FROM cambios WHERE cliente_id NOT LIKE '${PREFIJO_BOCETO}%'`, { remoto: true })[0]?.n;
const sql = sentencias(actualesRemotos);
await writeFile(".qa-local/boceto-staging.sql", sql.join("\n"), { mode: 0o600 });
wrangler(["--file", ".qa-local/boceto-staging.sql"], { remoto: true });
const qaDespues = consultar(`SELECT COUNT(*) n FROM cambios WHERE cliente_id NOT LIKE '${PREFIJO_BOCETO}%'`, { remoto: true })[0]?.n;
if (qaAntes !== qaDespues) throw Error("Cambiaron filas que no son del boceto. Revisa el respaldo.");
const contar = consultar(`SELECT tipo, SUM(eliminado=0) vivos, SUM(eliminado=1) eliminados FROM cambios WHERE cliente_id LIKE '${PREFIJO_BOCETO}%' GROUP BY tipo`, { remoto: true });
console.log(`Staging (${entornoRemoto}, ${ID_STAGING}): ${sql.length} sentencias.`, JSON.stringify(contar));
console.log(`Filas ajenas al boceto sin cambios: ${qaDespues}.`);

if (claveNueva) {
  await writeFile(CREDENCIALES, `# Staging · cuenta de cliente del boceto\n\nNo subir a git ni pegar en el PR.\n\n- Entorno: https://claude-rediseno-demo.santiago-fitness-method.pages.dev/entrar (staging, D1 santiago-staging)\n- Cliente: Alicia Rivera (sintética)\n- Email: \`${clientes[0].persona.email}\`\n- Contraseña: \`${clave}\`\n- Creada: ${new Date().toISOString()} por scripts/staging-datos-boceto.mjs\n`, { mode: 0o600 });
}
console.log(`Credenciales de Alicia: ${CREDENCIALES}`);
