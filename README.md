# Birdie Blitz • Tour Edition

## Start a private game

1. Extract the entire ZIP. Install Node.js 24 if needed.
2. In a terminal, open the extracted folder and run `node server.cjs`. All libraries are included.
3. On the host, open http://localhost:8080. On a trusted private network, guests can open the host computer’s LAN address with port 8080. Use guest play on plain HTTP.
4. Choose Online Play → Private Lobby. Share the site address and six-character code. Everyone else opens Online Play, enters the code and chooses Join. The host picks a course, hole count and Start Match. Keep the server running.
5. Press Ctrl+C in the terminal when everyone has finished.

## Host the full game online

Use a Node web service or the included Dockerfile. Run one instance with a persistent, writable disk. Serve HTTPS through your host. The start command is `node server.cjs`. PORT defaults to 8080. Set DB_PATH to a file on your disk, such as `/data/blitz.sqlite`. The Dockerfile uses that path and runs as the node user. Back up the database. Restarting the service closes active matches.

Keep the database private. Serve only the Node app. Never publish this folder as a static directory. Use the separate BirdieBlitz-Web.zip for static hosting. Only the running Node app enables server-scored play, ranked games and account sync.

## Accounts and competition

- Under Clubhouse → Tour Account, choose Save this golfer online. Copy the private key and store it in a password manager. Use that key to sign in on another device. Anyone with the key can use the account. Lost keys cannot be recovered. Use one device at a time and sign out before switching.
- In Ranked 1v1, each player needs a separate account. The host shares a code with one opponent. Three holes, lowest score wins. Ratings start at 800, with Bronze, Silver, Gold, Platinum, Diamond and Golf Legend at 100-point increments. Leaving an active duel forfeits it.
- Casual play supports 2–8 players. Keep the match open. After 150 seconds without a shot the turn holder takes the hole limit. A player disconnected for over 65 seconds may be marked out and take the stroke cap on remaining holes. Match state lives in memory. There is no mid-round rejoin.
- The server checks turns and calculates ball positions, strokes and ratings. This build is intended for friends. Equipment and solo progress are client-reported and competitive play has no anti-cheat or identity verification. Put traffic limits at the hosting edge before sharing broadly.

## Arcade features

Clubhouse contains the golfer roster, combo book, range, UTC daily hole and demo. The range has five targets and unlimited balls. Land inside a 12-yard ring to score a hit. Collect the Comet ball by finishing the daily hole at par or better, then equip it in Pro Shop → Balls. Earn 100 coins and XP for each combo mastered with five clean landings. Settings controls speech and instant replay. Speech uses available browser voices. Skip a replay with R or the on-screen button.
