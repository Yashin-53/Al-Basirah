# Al-Basirah
Multilingual MERN blogging platform (MVC). Needs Node 20.6+ and MongoDB (local or Atlas).

## Run
    cd server && cp .env.example .env    # edit JWT_SECRET and admin password
    npm install && npm run dev
    cd ../client && npm install && npm run dev
Open http://localhost:5173. On a phone (same Wi-Fi) use the Network URL Vite prints.

## Production
    cd client && npm run build
    cd ../server && npm start           # serves API and site on port 5000
Use HTTPS. Photos are saved in server/uploads, so the host needs a persistent disk (or move to Cloudinary).

## MVC
Model: server/models. Controller: server/controllers (+ routes, middleware). View: client/src.

## Word links
Select a word in the editor and tap "Link selected word".
`[[word]]` searches Al-Basirah, `[word](https://...)` opens a website.
