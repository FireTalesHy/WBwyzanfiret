# Demandes des joueurs et comptes : mise en route sur Vercel

Le site reste servi par GitHub Pages, mais la page **Demandes** et la **connexion** passent par des fonctions
hébergées sur Vercel (dossier `api/`). Tant que les réglages ci-dessous ne sont pas faits, le formulaire répond
« La base de données n'est pas encore configurée ».

## 1. La base de données (Upstash Redis, gratuit)
Sur vercel.com, projet **WBwyzanfiret** → onglet **Storage** → **Create Database** → **Upstash for Redis** (offre gratuite),
puis connecte-la au projet. Vercel ajoute tout seul `KV_REST_API_URL` et `KV_REST_API_TOKEN`.

## 2. Les variables d'environnement
Projet → **Settings** → **Environment Variables** :

| Nom | Valeur |
|---|---|
| `AUTH_SECRET` | facultatif : sans lui, la clé des sessions est tirée du jeton de la base |
| `ADMIN_EMAILS` | les adresses « host » en plus de fouyutab@gmail.com, cedric.babec@gmail.com et dedouchec@gmail.com (déjà dans le code), séparées par des virgules |
| `GOOGLE_CLIENT_ID` | l'identifiant client OAuth Google (étape 3) |

Redéploie ensuite le projet (Deployments → … → Redeploy) pour que les variables soient prises en compte.

## 3. La connexion Google
Sur console.cloud.google.com → **API et services** → **Identifiants** → **Créer des identifiants** →
**ID client OAuth** → type **Application Web**. Dans **Origines JavaScript autorisées**, ajoute :
- `https://firetaleshy.github.io`
- l'adresse du site sur Vercel (par exemple `https://gamebank-gamma.vercel.app`)

Copie l'**ID client** (il finit par `.apps.googleusercontent.com`) dans `GOOGLE_CLIENT_ID`. Ce n'est pas un secret.

## 4. L'adresse Vercel du site
`js/account.js` appelle les fonctions à l'adresse `VERCEL_URL` quand le site est ouvert depuis GitHub Pages.
Elle vaut `https://gamebank-gamma.vercel.app` : si ton projet a une autre adresse sur Vercel, change cette ligne.

## Qui voit quoi
- **Tout le monde** peut envoyer une demande (5 par heure et par connexion, avec un piège à robots).
- **Un joueur connecté** (Google ou e-mail + mot de passe) suit ses demandes et lit les réponses.
- **Les hosts** voient toutes les demandes, changent leur statut, répondent et notent en interne.
  Pour être host, il faut se connecter **avec Google** avec une adresse de la liste : Google garantit que l'adresse
  t'appartient. Un compte e-mail + mot de passe n'est jamais host, et on ne peut pas en créer un avec une adresse host.

Les mots de passe sont chiffrés (scrypt) et les sessions sont signées : rien n'est lisible dans la base.
