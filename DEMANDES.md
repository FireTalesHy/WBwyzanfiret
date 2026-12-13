# Demandes des joueurs et comptes : mise en route sur Vercel

Le site reste servi par GitHub Pages, mais la page **Demandes** et la **connexion** passent par des fonctions
hébergées sur Vercel (dossier `api/`). Tant que les réglages ci-dessous ne sont pas faits, le formulaire répond
« La base de données n'est pas encore configurée ».

## 1. La base de données (Upstash Redis, gratuit)
Sur vercel.com, projet **WBwyzanfiret** → onglet **Storage** → **Create Database** → **Upstash for Redis** (offre gratuite),
puis connecte-la au projet. Vercel ajoute tout seul `KV_REST_API_URL` et `KV_REST_API_TOKEN`.

## 2. Le code host
Projet → **Settings** → **Environment Variables** → ajoute `HOST_CODE` : un code que tu choisis (6 caractères ou plus)
et que tu donnes seulement à l'équipe. Redéploie ensuite le projet.

Les adresses de l'équipe (fouyutab@gmail.com, cedric.babec@gmail.com, dedouchec@gmail.com, plus celles de
`ADMIN_EMAILS` si tu en ajoutes) ne peuvent créer leur compte qu'avec ce code : sans lui, personne ne peut
prendre ton adresse pour lire les demandes. Pour créer ton compte : **Connexion** → **Créer un compte** →
**Tu fais partie de l'équipe ?** → indique le code.

## 3. L'adresse Vercel du site
`js/account.js` appelle les fonctions à l'adresse `VERCEL_URL` (`https://gamebank-gamma.vercel.app`)
quand le site est ouvert depuis GitHub Pages.

## Qui voit quoi
- **Tout le monde** peut envoyer une demande (5 par heure et par connexion, avec un piège à robots).
- **Un joueur connecté** (e-mail + mot de passe) suit ses demandes et lit les réponses.
- **Les hosts** voient toutes les demandes, changent leur statut, répondent et notent en interne.
  Pour être host, il faut une adresse de la liste ET un compte créé avec le code host.
- Il n'y a pas encore de « mot de passe oublié » : le site n'envoie pas d'e-mails.

Les mots de passe sont chiffrés (scrypt) et les sessions sont signées : rien n'est lisible dans la base.
