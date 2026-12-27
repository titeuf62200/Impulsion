# IMPULSION V4.1 — Coaching, performances et santé

## Démarrer
Ouvrir `index.html` dans un navigateur moderne, idéalement depuis un hébergement HTTPS. Pour un essai sur ordinateur, un serveur HTTP local est possible (`python -m http.server 8000` dans ce dossier). Le projet contient un profil initial générique, à personnaliser dans Profil. Les profils et historiques résident sur le navigateur dans localStorage : ils ne sont pas des comptes authentifiés. La même origine conserve les données des versions antérieures. Exporte régulièrement une sauvegarde et ne la publie jamais.

## Coach personnalisé
Le profil permet de choisir le sexe utilisé pour l’estimation énergétique, l’âge, la taille, le poids, l’objectif (perte de graisse, maintien ou prise musculaire), le niveau d’activité, le lieu, la durée et le nombre de séances, les aliments appréciés et le budget. La formule Mifflin-St Jeor estime le métabolisme de repos ; un facteur d’activité estime la dépense totale. Les objectifs proposés restent modifiables. Les valeurs sont recalculées pour chaque profil et les objectifs manuels restent possibles. Les objectifs ne sont pas une prescription médicale. Le coach ne réduit pas automatiquement les apports et n’ajoute pas automatiquement les dépenses de la montre au budget alimentaire.

Les recettes sont des exemples et leurs valeurs sont approximatives ; le moteur de préférences propose une sélection dans le catalogue local. Les allergies et ingrédients doivent être vérifiés par l’utilisateur.

## Carnet de musculation
45 mouvements prédéfinis et ajouts libres. Chaque séance peut être modifiée, avec saisie des séries, des charges en kg, des répétitions ou de la durée. Pour les haltères, saisir la charge par main de manière cohérente ; pour le poids du corps, saisir 0 kg de charge ajoutée. Les comparaisons portent sur le même mouvement et tiennent compte du volume de répétitions. La fatigue est déclarée par l’utilisateur et les données de sommeil peuvent éclairer la récupération sans diagnostic. Les suggestions évoluent avec les semaines et le lieu d’entraînement ; préserver une marge de répétitions et modifier les séances selon le ressenti. Les liens YouTube sont des recherches et non des tutoriels validés.

Les trophées récompensent des paliers de régularité : séances effectuées, séances planifiées suivies, journal alimentaire renseigné, variété des mouvements documentés. Les jours de repos ne cassent pas une série. Aucun trophée ne récompense une restriction excessive ou une perte rapide. La tendance du poids compare les moyennes de deux semaines lorsque suffisamment de mesures existent.

## Food Scan expérimental
Modèle `onnx-community/swin-finetuned-food101-ONNX`, licence Apache-2.0, Transformers.js 3.8.1, WASM q8. Téléchargement initial du modèle quantifié d’environ 93 Mo, plus le moteur. Internet nécessaire au premier chargement, le cache dépend du navigateur. Les photos sont traitées dans le navigateur, pas envoyées à une API de classification. Le modèle classe l’image entière dans 101 catégories, ne détecte pas séparément tous les ingrédients et ne mesure pas leur poids. Les suggestions doivent être confirmées. 26 références nutritionnelles génériques approximatives sont intégrées, pas une base Ciqual exhaustive ; pour les autres plats, saisie manuelle. Les calories et macros peuvent être corrigées avant enregistrement. Aucun appel API payant. Le fonctionnement réel du téléchargement et de l’inférence doit être validé sur le téléphone et l’hébergement cible.

## Passerelle Android / Health Connect
Le dossier `android-connect` contient les sources d’une application Android compagnon en lecture seule. Ouvrir ce dossier dans Android Studio avec JDK 17 et SDK Android 36, synchroniser Gradle, puis compiler et tester sur le téléphone. Aucun APK compilé n’est fourni ; les dépendances et la compilation native n’ont pas été validées dans cet environnement.

Sur le téléphone, autoriser Samsung Health à écrire les données souhaitées dans Health Connect. Dans IMPULSION Connect, choisir les autorisations de lecture puis exporter les sept derniers jours. Dans la version web, ouvrir Santé et importer le fichier JSON. Les pas, minutes d’exercice, sommeil, fréquence cardiaque, calories actives/totales, poids et masse grasse sont ciblés selon disponibilité et permissions. L’exporteur n’a pas de permission réseau, ne lit rien en arrière-plan et n’envoie rien automatiquement. Les données de BMR et VO₂ max peuvent être importées via le format JSON mais ne sont pas lues par cet exporteur initial. Les exports Samsung Health bruts ne correspondent pas au format. La synchronisation automatique nécessitera une étape supplémentaire et un backend sécurisé.

Exemple fictif de format (tous les champs sauf date sont facultatifs) :
```json
{"schema":"impulsion-health-v1","days":[{"date":"2027-01-02","steps":8200,"minutes":45,"sleep":7.5,"heartRate":78,"restingHeartRate":62,"activeCalories":450,"totalCalories":2700,"bmr":1880,"weight":75,"bodyFat":24,"vo2max":40}]}
```
Pas et minutes sont des totaux journaliers, sommeil en heures, calories en kcal, poids en kg, FC en bpm, masse grasse en %, VO₂ max en ml/kg/min. Les mesures fournies remplacent celles de la date, sans cumuler les mêmes jours. Ne pas confondre calories actives, dépense totale et métabolisme basal.

## Publication et confidentialité
Utiliser un nouveau dépôt dédié, par exemple `impulsion`, sans données personnelles. Déposer `index.html`, `embleme-impulsion.webp` et `logo-impulsion.webp` à la racine, puis activer GitHub Pages sur la branche principale. Le dossier Android n'est pas nécessaire pour héberger la page web. Ne pas publier de sauvegardes JSON réelles. L’accès partagé à la page ne signifie pas que les données sont synchronisées : les profils restent locaux. Pour une version multi-comptes, prévoir une authentification, un espace de données séparé, des règles d’accès par utilisateur, un consentement et des fonctions d’export/suppression. Aucun serveur distant n’a été déployé.

## Vérification
Révision 4.1.1 — Les nouveaux profils démarrent à la date locale. Si l’écriture échoue, l’import Santé et la restauration conservent les anciennes données. Les dates des profils existants restent inchangées.

Tests Chromium sur ressources locales à 360 et 1 280 pixels de largeur avec données fictives. Navigation, profil, persistance d’un repas, import Santé valide et invalide, restauration et simulation de stockage plein vérifiés. Compilation Android, inférence Food-101, téléphone physique et hébergement GitHub Pages à vérifier.

Les sites GitHub Pages du même domaine partagent le stockage local du navigateur. Sur un appareil partagé, utiliser des profils de navigateur distincts. Importer uniquement ses propres sauvegardes de confiance.
