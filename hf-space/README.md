---
title: Atelier Croquis IA
emoji: ✏️
colorFrom: indigo
colorTo: red
sdk: docker
app_port: 7860
pinned: false
---

# Atelier Croquis — Serveur Python (SAM 2 Hiera Tiny + LineArt ONNX)

Ce serveur transforme une photo en tutoriel de dessin étape par étape grâce à :
- **SAM 2 Hiera Tiny** (ONNX, ~148 Mo) : détourage précis du sujet par points `+` (à garder) et `−` (à retirer).
- **Informative Drawings LineArt** (ONNX, ~16 Mo) : extraction de traits noirs propres façon BD / cahier de dessin.
- **Décomposition progressive** : guides ovales ajustés, silhouette fermée lissée, puis révélation des traits des plus structurants aux plus fins.

## Endpoints
- `GET /` — Page d’état du serveur.
- `GET /health` — Vérification de disponibilité et du chargement des modèles.
- `POST /api/preview-mask` — Aperçu rapide du détourage (avec cache mémoire de l’encodeur par photo).
- `POST /api/generate` — Génération complète du tutoriel en 4, 5, 6 ou 8 étapes PNG.

## Déployer gratuitement sur Hugging Face Spaces
1. Créez un compte gratuit sur [huggingface.co](https://huggingface.co).
2. Cliquez sur **New Space**, choisissez :
   - **SDK** : `Docker` (`Blank`)
   - **Hardware** : `CPU basic · 2 vCPU · 16 GB RAM` (gratuit)
   - **Visibility** : `Public` (nécessaire pour que votre smartphone y accède sans jeton)
3. Téléversez les 5 fichiers de ce dossier : `README.md`, `Dockerfile`, `requirements.txt`, `app.py` et `pipeline.py`.
4. Attendez la fin du build (~2 à 4 min), puis copiez l’URL directe de votre Space (format `https://votre-pseudo-atelier-croquis-ia.hf.space`) dans **Atelier Croquis → Configurer l’API → Serveur Python**.

> **Note** : Au premier démarrage (ou après 48 h d’inactivité), le Space télécharge les ~164 Mo de modèles ONNX en arrière-plan (~30 à 60 s). Ensuite, chaque photo prend environ **5 à 10 secondes** sur CPU.
