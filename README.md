# ProjetHTML5
# 🎵 SoundForge – Studio de Création et de Partage Musical en Ligne

## 📖 Description du projet
**SoundForge** *(nom personnalisable)* est une application web interactive de création musicale directement accessible depuis un navigateur, sans installation ni logiciel externe. 

L'application permet à chaque utilisateur de composer ses propres boucles rythmiques et mélodiques grâce à un séquenceur intégré, de visualiser le rendu sonore en temps réel, puis de **publier sa création** sur le fil communautaire du site. Les autres visiteurs peuvent écouter les morceaux publiés, consulter la structure des pistes et s'en inspirer.

### Fonctionnalités principales
* **Studio de création (Séquenceur) :** Grille interactive multi-pistes (batterie, basse, synthétiseur) avec contrôle du tempo (BPM) et du volume par piste.
* **Visualiseur audio en temps réel :** Affichage dynamique de la forme d'onde et du spectre des fréquences pendant la lecture.
* **Publication & Galerie communautaire :** Sauvegarde de la composition (titre, nom de l'artiste, données de la partition) et publication instantanée sur la page d'accueil du site.
* **Lecteur intégré :** Écoute des morceaux créés par la communauté avec système de mentions « J'aime » et filtrage par style ou nouveauté.

---

## 👥 Membres de l'équipe et répartition des rôles
* **Gabin Poultier** – *Développement Audio & Visualisation :* Conception du moteur sonore (Web Audio API), gestion de l'horloge du séquenceur, synthèse des instruments et rendu graphique sur Canvas.
* **Paul Marceron** – *Interface UI/UX & Système de Publication :* Intégration HTML5/CSS3 responsive, gestion du stockage et de la sérialisation des morceaux (JSON), développement du fil de publication et du lecteur communautaire.

---

## 🛠️ Technologies utilisées
* **HTML5 :** Structure sémantique, élément `<canvas>` pour le visualiseur audio, API Drag & Drop.
* **CSS3 :** Mise en page Flexbox / CSS Grid, animations d'interface et thème sombre type console studio.
* **JavaScript (ES6+) :** Logique applicative, manipulation du DOM et programmation asynchrone.
* **Web Audio API :** Génération de sons (`OscillatorNode`), gestion du gain (`GainNode`) et analyse des fréquences (`AnalyserNode`).
* **Stockage / Base de données :** `LocalStorage` (et/ou *Firebase Realtime Database* pour le partage en ligne entre utilisateurs).
* **Outils :** Git & GitHub, GitHub Pages (hébergement).
