# Wellness Hologram

L’impact quotidien de tes actions santé, visualisé sur un corps hologramme. Sommeil, HRV, séances, café, compléments, sauna, bain froid et sédentarité sont reliés à dix systèmes du corps, avec une fiche scientifique (mécanisme, niveau de preuve, référence) et des recommandations pour aujourd’hui ou demain. Interface en français et en anglais.

App personnelle : un seul profil, protégé par un code d’accès.

## Sources de données

| Source | Ce qui est lu | Règle |
|---|---|---|
| **Oura** (OAuth) | Sommeil (durée, sommeil profond, heure de coucher), HRV, FC de repos, écart de température, fréquence respiratoire, readiness, pas, sédentarité (plus longue période inactive, calculée sur les tranches de 5 min), séances, VO2 max, âge cardiovasculaire, tags (café, alcool, sauna, bain froid) | Source principale : fait foi pour tout ce qu’elle mesure |
| **Garmin** (clé d’API personnelle) | Activités | N’ajoute que les séances qu’aucune séance Oura ne recouvre le même jour |
| **Saisies dans l’app** | Checklist des compléments (avec l’heure), cafés, sauna, bain froid, alcool, protéines des repas | Enregistrées côté serveur, prioritaires sur les tags Oura du même jour |

Une synchro tourne chaque matin (cron Vercel, 05:30 UTC) même si l’app n’est pas ouverte, et à l’ouverture si la dernière date de plus de 2 h. Les 14 derniers jours sont relus à chaque synchro, ce qui rattrape le sommeil qu’Oura ne publie qu’après l’ouverture de son app.

## Mise en ligne (Vercel)

1. Sur vercel.com : **Add New > Project**, importer le dépôt `wellness-hologram`.
2. Dans le projet : **Storage > Marketplace > Upstash > Redis**, relié au projet. Vercel ajoute `KV_REST_API_URL` et `KV_REST_API_TOKEN`.
3. **Settings > Environment Variables** (voir `.env.example`) :
   - `APP_PASSWORD` : ton code d’accès ;
   - `SESSION_SECRET` et `CRON_SECRET` : deux chaînes aléatoires différentes (`openssl rand -hex 32`) ;
   - `PROFILE_WEIGHT_KG`, `PROFILE_BIRTH_YEAR`.
4. Déployer. Sur l’iPhone, ouvrir l’adresse dans Safari puis **Partager > Sur l’écran d’accueil**.

## Connecter Oura

1. Sur https://cloud.ouraring.com/oauth/applications : créer une application (ou réutiliser une existante).
2. URL de redirection : `https://<ton-adresse-vercel>/api/oura/callback`.
3. Dans Vercel : `OURA_CLIENT_ID`, `OURA_CLIENT_SECRET`, `OURA_REDIRECT_URI` (la même URL), puis redéployer.
4. Dans l’app : **Connexions > Connecter**. La première synchro remonte 90 jours.

Un abonnement Oura actif est nécessaire pour l’accès API.

## Connecter Garmin

API personnelle Garmin Connect : une clé créée par toi, échangée par le serveur contre un jeton de 24 h (gardé en cache dans Redis). Garmin n'apporte que les séances qu'Oura n'a pas.

1. Sur connect.garmin.com (web, pas l'app) : **Paramètres > Clé d'API personnelle > Créer une clé**, accepter les conditions, choisir la durée (30, 90, 180 jours ou 1 an). Copier la clé : Garmin ne l'affiche qu'une fois.
2. Dans Vercel > Settings > Environment Variables : `GARMIN_API_KEY` (la clé), et si tu veux le rappel d'expiration dans l'app `GARMIN_KEY_EXPIRES` (AAAA-MM-JJ). Puis **Deployments > Redeploy**.
3. Dans l'app : **Connexions > Tester** (lit 30 jours sans rien écrire), puis **Synchroniser**.

Messages possibles : 401/403/404 = clé expirée, supprimée ou mal copiée ; 5xx = incident côté Garmin (nouvel essai automatique à la synchro suivante).
À l'expiration de la clé, en créer une nouvelle et remplacer la variable.

## Développement

```bash
npm install
cp .env.example .env.local   # au minimum APP_PASSWORD et SESSION_SECRET
npm run dev                  # http://localhost:3000 ; sans Redis, stockage en mémoire et mode démo
npm test                     # normalisation Oura et Garmin, fusion, validation des saisies
```

## Structure

- `app/api/` : connexion, OAuth Oura, synchro manuelle (`/api/sync`), synchro du matin (`/api/cron`), état (`/api/state`), saisies (`/api/log`).
- `lib/sources/` : clients Oura et Garmin, classement des activités, fusion des sources.
- `lib/manual.ts` : validation des saisies.
- `public/app/` : l’interface (HTML, `core.js` pour les données, le moteur d’impact et les recommandations, `ui.js` pour l’affichage, la scène 3D et la synchro). Sans serveur joignable, elle tourne en mode démo sur 60 jours simulés.

Le moteur est déterministe et ne transmet aucune donnée à un modèle d’IA. Les références scientifiques des fiches renvoient à une recherche par titre sur PubMed ; elles sont à vérifier avant de s’y fier.

## Prochaines étapes

- Import de l’export Foodvisor pour les protéines et les fibres.
- Webhooks Oura pour une mise à jour sans attendre le matin.
- Recherche bibliographique à la demande quand un motif apparaît dans les données.
