# Desplegar RouloGames en un VPS

Guía para servir RouloGames con `server.js` (Node) desde un VPS propio, en lugar de (o además de) Cloudflare.

**Por qué:** en días de partido las operadoras españolas bloquean rangos de IPs de Cloudflare por orden de LaLiga, y RouloGames cae aunque no tenga nada que ver. Un VPS sirve la web desde su propia IP, fuera de esos rangos.

La guía asume **Ubuntu 22.04/24.04 o Debian 12**, acceso SSH como un usuario con `sudo`, y un dominio o subdominio (aquí `juegos.tudominio.com`; cámbialo por el tuyo).

```text
Navegador ──HTTPS:443──▶ Caddy (VPS) ──HTTP:3025──▶ node server.js
                         certificado TLS            salas en memoria
                         automático                 storage/leaderboard.json
```

- **Caddy** es el *reverse proxy*: recibe el tráfico HTTPS público, gestiona el certificado de Let's Encrypt él solo y reenvía las peticiones a Node.
- **systemd** mantiene `node server.js` vivo: lo arranca al encender el VPS y lo reinicia si se cae.
- **ufw** (firewall) deja abiertos solo SSH, 80 y 443. El 3025 queda cerrado al exterior, así que nadie se salta Caddy.

---

## 1. DNS: apuntar el dominio al VPS

Crea un registro **A** `juegos.tudominio.com → IP_DEL_VPS` (y un **AAAA** si el VPS tiene IPv6).

> ⚠️ Si el dominio está en Cloudflare, pon ese registro en **"DNS only" (nube gris)**, no en "Proxied" (nube naranja). Con la nube naranja el tráfico vuelve a pasar por las IPs de Cloudflare y te bloquean igual durante el fútbol, que es justo lo que quieres evitar.

Comprueba que resuelve a la IP del VPS (no a una IP de Cloudflare):

```powershell
Resolve-DnsName juegos.tudominio.com
```

## 2. Preparar el VPS

Conéctate por SSH y actualiza el sistema:

```bash
ssh usuario@IP_DEL_VPS
sudo apt update && sudo apt upgrade -y
sudo apt install -y git curl ufw
```

### Firewall

**Abre SSH antes de activar ufw**, o te quedas fuera del servidor:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

El puerto 80 hace falta aunque todo vaya por HTTPS: Let's Encrypt lo usa para verificar que el dominio es tuyo, y Caddy redirige de 80 a 443.

### Node.js 20+

El `package.json` exige `node >=20`. La versión de los repos de Ubuntu suele ser más antigua, así que usa NodeSource:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node --version   # debe ser v20 o superior
```

### Usuario dedicado

La app corre con su propio usuario sin privilegios (`roulo`). Así, si alguien encontrara un fallo en el servidor, no tendría acceso root a la máquina.

```bash
sudo adduser --system --group --home /opt/roulogames roulo
```

## 3. Descargar el código

```bash
sudo -u roulo git clone https://github.com/vpedrosadev-ai/roulogames_web.git /opt/roulogames/app
cd /opt/roulogames/app
sudo -u roulo npm install --omit=dev
```

- `--omit=dev` no instala `wrangler`, que solo sirve para Cloudflare. En tiempo de ejecución el proyecto no tiene dependencias.
- Si el repo es **privado**, `git clone` pedirá credenciales. Lo más limpio es una *deploy key* de solo lectura: genera una clave SSH en el VPS y añádela en GitHub → repo → Settings → Deploy keys ([docs](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys)).

Prueba rápida de que arranca:

```bash
sudo -u roulo node server.js
# Ctrl+C para pararlo
```

## 4. Variables de entorno

`server.js` **no lee ningún fichero `.env`** (no usa dotenv): solo ve las variables del proceso. Las cargará systemd desde un fichero que solo pueden leer root y el usuario `roulo`:

```bash
sudo tee /etc/roulogames.env > /dev/null <<'EOF'
PORT=3025
# Opcionales: déjalas comentadas si no las usas
# YOUTUBE_API_KEY=
# YOUTUBE_SEARCH_API=1
# SPOTIFY_CLIENT_ID=
# SPOTIFY_CLIENT_SECRET=
EOF
sudo chown root:roulo /etc/roulogames.env
sudo chmod 640 /etc/roulogames.env
```

Rellena las claves con `sudo nano /etc/roulogames.env`. Nunca las subas al repo.

## 5. Servicio systemd

```bash
sudo tee /etc/systemd/system/roulogames.service > /dev/null <<'EOF'
[Unit]
Description=RouloGames (node server.js)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=roulo
Group=roulo
WorkingDirectory=/opt/roulogames/app
EnvironmentFile=/etc/roulogames.env
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3

# Endurecimiento: la app solo puede escribir en su carpeta
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/roulogames/app/storage
PrivateTmp=true

[Install]
WantedBy=multi-user.target
EOF
```

`storage/` es donde `server.js` guarda el ranking (`leaderboard.json`) y el audio temporal. Créala antes de arrancar, porque `ReadWritePaths` necesita que exista:

```bash
sudo -u roulo mkdir -p /opt/roulogames/app/storage
sudo systemctl daemon-reload
sudo systemctl enable --now roulogames
sudo systemctl status roulogames
curl -I http://127.0.0.1:3025/
```

Logs en directo: `journalctl -u roulogames -f`

## 6. Caddy (HTTPS)

Instalación desde el repo oficial ([docs](https://caddyserver.com/docs/install#debian-ubuntu-raspbian)):

```bash
sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
sudo apt update && sudo apt install -y caddy
```

Configuración: estas pocas líneas bastan, Caddy pide y renueva el certificado él solo.

```bash
sudo tee /etc/caddy/Caddyfile > /dev/null <<'EOF'
juegos.tudominio.com {
    encode gzip zstd
    reverse_proxy 127.0.0.1:3025
}
EOF
sudo systemctl reload caddy
```

Abre `https://juegos.tudominio.com` en el navegador. Si falla, mira `journalctl -u caddy -f`. El error típico es que el DNS aún no apunta al VPS o que el puerto 80 está cerrado.

> Los juegos usan *polling* y SSE (para los trabajos de audio/CSV), no WebSockets. `reverse_proxy` de Caddy ya hace streaming de SSE sin configuración extra.

## 7. Actualizar a una nueva versión

```bash
cd /opt/roulogames/app
sudo -u roulo git pull
sudo -u roulo npm install --omit=dev
sudo systemctl restart roulogames
```

> ⚠️ **Reiniciar borra las partidas en curso.** En `server.js` las salas viven en memoria (`Map`), no en una base de datos como D1. El ranking sí sobrevive porque está en `storage/leaderboard.json`. Actualiza cuando nadie esté jugando.

Opcional: guárdalo como script `/opt/roulogames/deploy.sh` para lanzarlo con un solo comando.

## 8. Descargador de audio (opcional)

Es lo único que funciona en el VPS y no en Cloudflare. En Linux, `server.js` busca `yt-dlp` y `ffmpeg` en el `PATH`:

```bash
sudo apt install -y ffmpeg
sudo curl -L https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp -o /usr/local/bin/yt-dlp
sudo chmod a+rx /usr/local/bin/yt-dlp

# Deno: yt-dlp lo necesita para resolver YouTube
sudo apt install -y unzip
curl -fsSL https://deno.land/install.sh | sudo DENO_INSTALL=/usr/local sh -s -- -y
sudo systemctl restart roulogames
```

yt-dlp encuentra `deno` en el `PATH` él solo. Si lo instalas en otra ruta, añade `DENO_BIN=/ruta/a/deno` a `/etc/roulogames.env`.

Ten en cuenta que:

- Está **abierto a cualquiera que tenga la URL**: cualquiera podría usar tu VPS para descargar audio. Si no lo necesitas, mejor no instales `yt-dlp`.
- YouTube bloquea a menudo las IPs de centros de datos, así que puede fallar aunque esté bien instalado.
- Mantén `yt-dlp` al día (`sudo yt-dlp -U`): YouTube cambia a menudo y las versiones viejas dejan de funcionar.

## 9. Mantenimiento

| Qué | Comando |
|---|---|
| Ver logs de la app | `journalctl -u roulogames -f` |
| Reiniciar la app | `sudo systemctl restart roulogames` |
| Estado | `systemctl status roulogames caddy` |
| Copia del ranking | `scp usuario@IP_DEL_VPS:/opt/roulogames/app/storage/leaderboard.json .` |
| Parches de seguridad automáticos | `sudo apt install -y unattended-upgrades` |

## Recordatorios

- **Dos backends:** Cloudflare sirve `worker.js` y el VPS sirve `server.js`. Cualquier cambio de API o de reglas va en los dos (ver `CLAUDE.md`). Si dejas solo el VPS, puedes ignorar `worker.js`.
- **El ranking no se comparte:** el del VPS (`leaderboard.json`) y el de Cloudflare (D1) son independientes.
- **Las salas tampoco:** una sala creada en el VPS no existe en Cloudflare, y al revés. Todos los jugadores de una partida tienen que entrar por la misma URL.
