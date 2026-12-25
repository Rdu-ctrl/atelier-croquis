# Atelier Croquis — Apprendre à dessiner étape par étape

**Atelier Croquis** est une application web interactive (PC et mobile) qui transforme n’importe quelle photo d’objet, d’animal ou de personnage de bande dessinée en une progression de dessin claire en 4, 5, 6 ou 8 étapes grâce à l’IA (**Google Gemini** ou **OpenAI**).

## Comment l’utiliser en 10 secondes

Aucune installation, aucun serveur requis :

1. Ouvrez **[`croquis-pas-a-pas-portable.html`](croquis-pas-a-pas-portable.html)** (un seul fichier autonome) ou [`index.html`](index.html) directement dans votre navigateur (Chrome, Safari, Firefox, Edge).
2. Explorez immédiatement les **2 exemples intégrés** (*Guerrier Gaulois style BD* et *Chat assis*) sans clé API.
3. Pour analyser vos propres photos, cliquez sur **« Configurer l’API »** en haut à droite, choisissez **Google Gemini** ou **OpenAI**, collez votre clé API, puis cliquez sur **« Tester la clé »** et **« Enregistrer »**.

## Fonctionnement pédagogique

1. **Formes de base et axes** — Cercles, ovales et axes de symétrie pour placer les proportions facilement.
2. **Silhouette globale** — Contour extérieur simplifié qui relie les volumes de base.
3. **Construction progressive** — À chaque étape intermédiaire, les traits déjà dessinés passent en gris repère et les **nouveaux traits** s’affichent en couleur vive (**rouge carmin** ou **bleu crayon**).
4. **Encrage final propre** — Tous les guides disparaissent pour laisser un dessin au trait noir net facile à recopier ou à colorier.

### Aides intégrées
- **Grille de proportions** (`3 × 3` ou `4 × 4`) superposable au croquis.
- **Calque photo** avec curseur d’opacité (`0 à 70 %`) pour vérifier l’alignement.
- **Vue Planche** + **Export PNG** (étape individuelle ou planche récapitulative complète) + **Impression** mise en page.
- **Régénération d’une étape** avec consigne libre (ex. *« traits plus simples »* ou *« moustache plus grande »*).

## Obtenir une clé API

- **Google Gemini** (recommandé : rapide et économique) : créez une clé sur [Google AI Studio](https://aistudio.google.com/apikey). Modèles par défaut : `gemini-3.8-flash` (analyse) et `gemini-nano-banana-2.1` (dessin).
- **OpenAI** : créez une clé sur [OpenAI Platform](https://platform.openai.com/api-keys). Modèles par défaut : `gpt-5-mini` (analyse) et `gpt-image-2.6-flare` (dessin).

> **Confidentialité** : votre clé API reste stockée uniquement dans le `localStorage` de votre navigateur et n’est envoyée qu’aux serveurs officiels du fournisseur choisi. Si vous changez d’avis, cliquez sur « Effacer la clé » dans la fenêtre de configuration.

## Conseils pour réussir vos photos

- Privilégiez un sujet bien **centré** sur un fond pas trop chargé.
- Pour une photo de bande dessinée ou de livre, photographiez **bien en face** et évitez les reflets sur le papier glacé.
- Pour un débutant, **5 étapes** en mode *Débutant* offrent le meilleur équilibre entre simplicité et fidélité.

## Structure des fichiers

| Fichier | Rôle |
| --- | --- |
| `croquis-pas-a-pas-portable.html` | Version tout-en-un (CSS + JS intégrés) idéale à ouvrir d’un double-clic ou à envoyer sur mobile |
| `index.html` | Structure HTML5 sémantique de l’application |
| `styles.css` | Styles « Atelier Croquis » responsive PC/mobile et feuille d’impression |
| `demos.js` | Exemples vectoriels complets intégrés (Guerrier Gaulois et Chat assis) |
| `ai-providers.js` | Client REST direct Google Gemini & OpenAI (analyse JSON + image-to-image) |
| `app.js` | Interactions, navigation, superpositions et export planche PNG sur `<canvas>` |
