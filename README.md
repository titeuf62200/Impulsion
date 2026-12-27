# IMPULSION V4.5.3 — Coaching, performances et santé

## Quotidien

- **Mon point de départ** distingue parcours, force, souffle et zones à ménager. En reprise, une série par mouvement avant deux jours validés (8 répétitions ou 20 secondes sans forte fatigue). Le plafond cardio par sport commence à 10 min et monte par paliers de 5 min après deux résultats suffisants sans forte fatigue. Fractionné possible à partir de 20 min. Les séances déjà commencées restent inchangées.
- **Sport** affiche six choix de cardio et des silhouettes par famille de mouvements. Ces illustrations aident à choisir un exercice, sans enseigner la technique. La pause est mémorisée par profil et la réduction des animations de l’appareil est respectée.
- **Profil** permet de créer, choisir ou ajouter un profil local. L’adresse est facultative et ne sert pas à se connecter. Les sauvegardes peuvent contenir des photos et des données sensibles. Ne les partagez pas. Seuls les fichiers de confiance doivent être importés.
- **Accueil** démarre le chronomètre du jour. Le temps écoulé est calculé même après rechargement. Pause, reprise et fin se trouvent dans Sport. Un carnet par date, une minuterie active par profil.
- **Nutrition → Recettes → Dans mon frigo** combine les ingrédients reconnus dans le stock saisi ou dans les goûts cochés. Les suggestions sont des assemblages simples sans filtrage des allergies. Le modèle expérimental Xenova/detr-resnet-50 (environ 43 Mo hors moteur) propose pomme, orange, banane, brocoli et carotte. Le moteur et les poids viennent de jsDelivr et Hugging Face. Validez les propositions avant ajout. La saisie au clavier fonctionne sans ce téléchargement.
- **Santé → Ma balance** accepte les mesures manuelles. L’indice viscéral est propre au fabricant. Les minutes d’exercice importées sont un total journalier et ne déclenchent pas de séance en direct.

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

Sur le téléphone, autoriser Samsung Health à écrire les données souhaitées dans Health Connect. Dans IMPULSION Connect, choisir les autorisations de lecture puis exporter les sept derniers jours. Dans la version web, ouvrir Santé et importer le fichier JSON. Les pas, minutes d’exercice, sommeil, fréquence cardiaque, calories actives/totales, poids et masse grasse sont ciblés selon disponibilité et permissions. L’exporteur n’a pas de permission réseau, ne lit rien en arrière-plan et n’envoie rien automatiquement. La passerelle demande aussi, séparément, la masse maigre, osseuse et hydrique, le métabolisme basal et le VO₂ max. Les exports Samsung Health bruts ne correspondent pas au format. Le site web continue de fonctionner par transfert de fichier.

Le projet Android doit rester dans son dossier du dépôt. Gradle y embarque le client web depuis le dossier parent. Le bouton « Ouvrir IMPULSION » ouvre une copie hors ligne dont le stockage est distinct de Chrome. Après autorisation, choisir le profil dans cette copie, puis Santé → Relier ce profil. Au prochain chargement ou retour au premier plan sur ce profil, le compagnon lit les sept derniers jours. Déconnexion depuis Santé ou révocation dans les réglages Android. Les fonctions réseau et téléchargements ne sont pas disponibles dans cette copie. Ce parcours natif reste expérimental et nécessite compilation et validation sur appareil.

Exemple fictif de format (tous les champs sauf date sont facultatifs) :
```json
{"schema":"impulsion-health-v1","days":[{"date":"2027-01-02","steps":8200,"minutes":45,"sleep":7.5,"heartRate":78,"restingHeartRate":62,"activeCalories":450,"totalCalories":2700,"bmr":1880,"weight":75,"bodyFat":24,"vo2max":40}]}
```
Pas et minutes sont des totaux journaliers, sommeil en heures, calories en kcal, poids en kg, FC en bpm, masse grasse en %, VO₂ max en ml/kg/min. Les mesures fournies remplacent celles de la date, sans cumuler les mêmes jours. Ne pas confondre calories actives, dépense totale et métabolisme basal.

## Publication et confidentialité
Utiliser un nouveau dépôt dédié, par exemple `impulsion`, sans données personnelles. Déposer `index.html`, `daily.js`, `personal.js`, `coach.js`, `pictos.js`, `studio.js`, `studio.css`, `alerts.js`, `embleme-impulsion.webp` et `logo-impulsion.webp` à la racine, puis activer GitHub Pages sur la branche principale. Le dossier Android n'est pas nécessaire pour héberger la page web. Ne pas publier de sauvegardes JSON réelles. L’accès partagé à la page ne signifie pas que les données sont synchronisées : les profils restent locaux. Pour une version multi-comptes, prévoir une authentification, un espace de données séparé, des règles d’accès par utilisateur, un consentement et des fonctions d’export/suppression. Aucun serveur distant n’a été déployé.

## Vérification
Révision 4.1.1 — Les nouveaux profils démarrent à la date locale. Si l’écriture échoue, l’import Santé et la restauration conservent les anciennes données. Les dates des profils existants restent inchangées.

Tests Chromium sur ressources locales à 360 et 1 280 pixels de largeur avec données fictives. Navigation, profil, persistance d’un repas, import Santé valide et invalide, restauration et simulation de stockage plein vérifiés. Compilation Android, inférence Food-101, téléphone physique et hébergement GitHub Pages à vérifier.

Les sites GitHub Pages du même domaine partagent le stockage local du navigateur. Sur un appareil partagé, utiliser des profils de navigateur distincts. Importer uniquement ses propres sauvegardes de confiance.


Pour la version 4.2, lancer `python tests/smoke.py` avec Chromium et Playwright Python. Les tests simulent les données de Health Connect côté JavaScript. Le capteur et le client Android ne sont pas testés par cette commande.

## Version 4.3

Les cinq onglets donnent accès au planning dans Accueil, aux recettes et aux courses dans Nutrition, aux performances dans Sport et à la santé dans Suivi. Les profils et historiques précédents restent disponibles sur la même origine et dans le même navigateur.

**Sport** propose un repos de 90 secondes après une série renseignée ou un enchaînement automatique configurable depuis « Cycles et alertes ». Les cycles chronomètrent le temps sans inventer des séries réalisées. La pause de la séance suspend le minuteur. Le bouton de pause du bandeau suspend uniquement le décompte. Les échéances sont enregistrées localement. Un navigateur suspendu, fermé ou en économie d’énergie peut retarder ou empêcher les alertes. Garder la page visible et utiliser un seul onglet. Le service worker affiche les notifications facultatives et ne collecte aucune mesure. Une montre peut relayer les notifications du navigateur selon ses paramètres. Health Connect ne déclenche ni les vibrations ni le départ de séance. Le compagnon hors ligne ne prend pas en charge les notifications web.

**Performances** regroupe les séries complètes des séances terminées par nom, type et date. La courbe en barres couvre au plus douze séances, le record et l’historique couvrent toutes les dates. Les recherches YouTube ne constituent pas une sélection de vidéos validées.

**Courses** exclut les articles cochés du partage, de la copie des manquants et des recherches Carrefour. Les quantités sont à vérifier. L’application ne modifie aucun panier et ne valide aucune commande.

Tester avec `python tests/smoke.py` et `python tests/training.py`. La variable LIVE permet de cibler la version déployée. Utiliser uniquement des données fictives.

## Version 4.4

Profil regroupe les informations personnelles, l’avatar et le bilan alimentaire. Le formulaire demande de confirmer le sexe utilisé pour l’équation, le niveau d’activité et l’objectif avant le premier calcul. Le bouton final enregistre et ouvre le bilan. Les anciens repères restent consultables dans les réglages manuels du bilan après le premier calcul. Les photos sont recadrées et réencodées sur l’appareil.

Le bilan utilise Mifflin–St Jeor sur le poids de départ et applique le facteur d’activité sélectionné. Pour une perte de poids, la diminution indicative est de 15 % avec un plafond de 400 kcal. Le maintien conserve la dépense estimée et la prise de masse ajoute 200 kcal. La cible protéique indicative vaut 1,4 g/kg pour deux séances par semaine ou 1,6 g/kg à partir de trois, sur le poids cible en perte ou le poids de départ sinon. Ces choix sont des approximations pour adultes, sans diagnostic médical. Les préférences guident les exemples et ne filtrent pas les allergies.

## Version 4.5

- Accueil affiche le programme à la date sélectionnée, le dernier effort enregistré, des indications de récupération et les portions du menu utilisé par Courses.
- Sport → Plan règle la discipline et les groupes prioritaires du profil. Sport → Séance → Changer aujourd’hui crée une exception locale à la date sélectionnée. Pour préserver les séries déjà saisies, les séances renseignées se modifient mouvement par mouvement.
- Les objectifs de charge utilisent les séries complètes de la dernière séance terminée du même mouvement. Le premier essai reste léger sans charge arbitraire. Le fractionné propose des intervalles de 30 s soutenues et 90 s faciles. Échauffement et retour au calme se font séparément.
- La comparaison demande au moins trois pesées dans chacune de deux périodes consécutives de sept jours. Les ajustements d’endurance sont des suggestions limitées en fonction de la récupération et de la régularité. Aucune réduction automatique des calories. Les conseils sur les compléments sont généraux.
- Suivi → Carnet enregistre le ressenti, une note et une photo facultative par jour. Comparaison libre entre deux dates. Les photos JPEG compressées utilisent le stockage du navigateur et sont incluses dans les exports non chiffrés. Une suppression locale ne supprime pas les copies déjà exportées. Ne jamais déposer de photos ou de sauvegardes dans le dépôt. En cas de manque de place, une sauvegarde refusée conserve les données précédentes.
- Tests avec données fictives et images de marque via `python tests/coach.py`, en complément des tests de navigation et de minuterie.

## Version 4.5.1

Dans Sport → Séance, « Matériel et zones du jour » filtre les suggestions de la date et du profil actifs. Le bouton « Sans matériel » désélectionne les équipements. Le choix « Jambes » au repos suspend aussi les suggestions de cardio pour cette date. Les mouvements impliquent parfois plusieurs zones. Le filtre reste indicatif. Les séries renseignées et les exercices personnalisés restent visibles.

Ouvrir « Alternatives » sur un mouvement pour choisir un autre exercice du même groupe. Un remplacement après saisie ajoute un mouvement et conserve les données précédentes. Le menu Modifier permet toujours un choix manuel hors filtre. Vérification avec `python tests/kit.py`.
