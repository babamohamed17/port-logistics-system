# PortFlow — Script oral de soutenance (diagrammes UML)

> **Conseil** : chaque bloc ci-dessous correspond à environ 30 à 60 secondes de parole.  
> Parlez lentement, regardez le jury, puis montrez le diagramme pendant la deuxième phrase.

---

## Entrée dans la modélisation

Avant d'entrer dans le code, nous avons modélisé PortFlow avec UML pour traduire les besoins d'Africa Corner en vues claires pour l'équipe et les encadrants. Je commence par les cas d'utilisation, qui montrent ce que chaque profil peut faire dans la plateforme, puis j'enchaîne sur les flux techniques et la structure du domaine.

---

## Diagrammes de cas d'utilisation

Passons maintenant au premier profil : l'administrateur.

---

### Cas d'utilisation — Rôle ADMIN

Ce diagramme décrit ce que peut faire l'administrateur une fois connecté avec le rôle ADMIN.

L'acteur ADMIN interagit avec sept cas d'utilisation regroupés dans le module Administration. Il peut gérer les utilisateurs, approuver les comptes en attente, modifier les rôles, consulter l'audit des changements de rôles, définir les politiques opérationnelles du terminal, visualiser les KPIs globaux et gérer les liens entre comptes utilisateurs et profils clients. Chacun de ces cas inclut obligatoirement l'authentification : sans JWT valide portant `ROLE_ADMIN`, la passerelle rejette la requête. L'administrateur est le seul acteur autorisé à accéder aux routes `/admin/*`. Ce diagramme correspond au besoin de supervision exprimé par notre encadrant entreprise : contrôler qui accède au système et avec quels droits.

Voyons maintenant l'acteur qui exécute les opérations au quotidien sur le terrain : l'agent.

---

### Cas d'utilisation — Rôle AGENT

Ici, nous modélisons le travail opérationnel au sein du terminal.

L'agent dispose de huit cas d'utilisation dans le module Opérations. Il enregistre les entrées et sorties de conteneurs — gate-in et gate-out —, déplace un conteneur dans le parc, l'affecte à un navire, gère les fiches navires et les emplacements de parc, traite la file d'attente des demandes et résout les exceptions comme un conflit de slot ou un conteneur en retard. Comme pour l'admin, chaque action passe par l'authentification avec un JWT `ROLE_AGENT` ou `ROLE_ADMIN`. Chaque opération respecte la machine à états du conteneur et crée un mouvement immuable pour la traçabilité. C'est le cœur métier de PortFlow : ce que l'agent fait dans l'interface se reflète directement dans le parc et dans l'historique des mouvements.

Le troisième profil est très différent : le client, qui ne voit que ses propres données.

---

### Cas d'utilisation — Rôle CLIENT

Ce diagramme modélise le portail client, conçu comme un espace strictement isolé.

Le client dispose de six cas d'utilisation : consulter ses KPIs, suivre ses conteneurs, voir les emplacements de parc qui le concernent, soumettre une demande — par exemple une sortie anticipée —, suivre l'état de ses demandes et exporter ses rapports. Tout est filtré par son `clientId` porté dans le JWT. L'isolation est garantie à deux niveaux : la passerelle vérifie le rôle CLIENT, et le service métier applique un filtre systématique sur `client_id` dans les requêtes SQL. Aucun cas d'utilisation client ne permet de modifier directement l'état du parc. Ce diagramme répond au besoin de visibilité identifié chez Africa Corner, sans exposer les opérations internes du terminal.

Les cas d'utilisation disent *qui* fait *quoi*. Les diagrammes de séquence précisent maintenant *comment* les composants échangent entre eux, en commençant par l'authentification.

---

## Diagrammes de séquence

> **Astuce globale** : les 3 séquences suivent toujours la même logique — **l'utilisateur agit → la passerelle vérifie → un service travaille → la réponse remonte**. Retenez les acteurs dans l'ordre, de gauche à droite sur le diagramme.

| Diagramme | Chaîne à retenir (gauche → droite) |
|-----------|-------------------------------------|
| JWT | React → Gateway → auth-service → MySQL |
| Gate-In | React → Gateway → operations-service → MySQL → SSE |
| ETA | React → Gateway → operations-service → ai-eta-service → Random Forest |

---

### Séquence — Authentification JWT

**Phrase à retenir :** *« Je me connecte, on vérifie, je reçois mon badge. »*

**Acteurs dans l'ordre :** React → API Gateway → auth-service → MySQL.

**Ce que vous dites au jury :**

L'utilisateur tape login et mot de passe dans React. La requête part vers la passerelle : c'est un chemin public, donc pas de JWT encore. La passerelle transmet à auth-service, qui cherche l'utilisateur en base et vérifie le mot de passe avec BCrypt. Si le compte est approuvé, un JWT est créé avec le rôle et le clientId. React le garde dans le localStorage. Après ça, chaque requête envoie `Authorization: Bearer` — c'est la clé d'entrée pour tout le reste du système.

**Transition :** Maintenant que l'utilisateur est connecté, voyons une vraie opération terrain : le gate-in.

---

### Séquence — Gate-In avec SSE

**Phrase à retenir :** *« J'entre un conteneur, le système enregistre, tout le monde est notifié. »*

**Acteurs dans l'ordre :** React → Gateway → operations-service → MySQL → SSE (broadcast).

**Les 4 étapes à mémoriser :**

1. **Envoi** — L'agent clique Gate-In dans React.
2. **Contrôle** — La passerelle valide le JWT ; operations-service vérifie le rôle AGENT ou ADMIN.
3. **Enregistrement** — On crée le Movement GATE_IN, le conteneur passe en IN_YARD, le slot devient OCCUPIED (sauvegarde MySQL).
4. **Notification** — Un événement SSE part vers le dashboard : les KPIs se mettent à jour sans recharger la page.

**Ce que vous dites au jury :**

En une phrase : l'agent envoie gate-in, le service enregistre trois choses — mouvement, statut conteneur, slot occupé — puis SSE prévient tout le monde en temps réel. C'est notre preuve de traçabilité et de temps réel.

**Transition :** Le troisième flux montre comment l'IA s'intègre dans la même chaîne.

---

### Séquence — Prédiction ETA (IA)

**Phrase à retenir :** *« Je saisis, Java appelle Python, le modèle répond, l'écran affiche. »*

**Acteurs dans l'ordre :** React (widget ETA) → Gateway → operations-service → ai-eta-service (FastAPI) → Random Forest.

**Les 4 étapes à mémoriser :**

1. **Saisie** — Distance, vitesse, météo, trafic dans le widget.
2. **Passage sécurisé** — Gateway valide le JWT, operations-service fait le relais.
3. **Prédiction** — FastAPI lance le Random Forest (300 arbres) → ETA + score de confiance.
4. **Affichage** — Le résultat remonte jusqu'à React, par ex. « 42 h, confiance 91 % ».

**Ce que vous dites au jury :**

L'important pour le jury : l'IA est un micro-service Python séparé, mais l'utilisateur passe toujours par la même API Gateway. Java ne fait pas le calcul : il délègue à Python, puis renvoie le résultat. Même sécurité, même porte d'entrée, service spécialisé derrière.

**Transition :** Les séquences montrent *qui parle à qui*. Les diagrammes d'activité racontent la même histoire, mais côté métier.

---

## Diagrammes d'activité

### Activité — Flux Gate-In complet

Ce diagramme d'activité raconte le gate-in comme une succession d'étapes métier, pas comme une liste d'appels techniques.

Tout commence quand l'agent saisit l'opération gate-in dans l'interface. Après authentification, le service opérations vérifie le rôle. Ensuite vient une décision importante : le conteneur existe-t-il déjà ? Si non, une nouvelle fiche est créée au statut RECEIVED ; si oui, on réutilise le conteneur connu, par exemple en cas de réentrée au terminal. Dans les deux cas, un emplacement libre du parc est affecté, un mouvement GATE_IN immuable est enregistré, le statut passe à IN_YARD, et un événement SSE déclenche le rafraîchissement des KPIs du dashboard. Ce diagramme complète la séquence Gate-In en mettant en avant la logique terrain : création ou réutilisation du conteneur, affectation du slot, traçabilité et notification temps réel.

Le second diagramme d'activité concerne la prédiction ETA, toujours du côté métier.

---

### Activité — Flux de prédiction ETA

Ici, nous suivons le parcours des données depuis la saisie jusqu'à l'affichage du résultat.

L'agent ou l'administrateur renseigne les paramètres opérationnels dans le widget ETA. La requête est authentifiée, relayée par `operations-service` vers `ai-eta-service`, le modèle Random Forest produit l'ETA en heures et l'indice de confiance, puis le résultat remonte jusqu'au widget sans rechargement de page. Le scénario modélisé est nominal : en cas d'indisponibilité du service IA, l'interface affiche un message de dégradation gracieuse plutôt qu'une erreur bloquante. Ce diagramme complète la séquence ETA en montrant les activités successives plutôt que le détail des messages entre chaque composant.

Après les flux dynamiques, voyons la structure statique du domaine : classes, états et bases de données.

---

## Diagramme de classes — Domaine opérations

Ce diagramme formalise les entités au cœur de `operations-service` et sert de référence pour le mapping JPA.

L'entité centrale est `Container` : elle porte le numéro ISO, la taille, le type, le statut, le client propriétaire et sa position actuelle dans le parc via `YardSlot`. Elle est reliée aux `ContainerMovement`, qui matérialisent chaque action physique de manière immuable, et aux `ContainerAssignment`, qui lient un conteneur à un `Vessel` pour le chargement ou le déchargement. Le statut du conteneur est une énumération `ContainerStatus` gérée par une machine à états stricte. Ce découpage évite un modèle monolithique : une fois créé, un mouvement ne se modifie plus, ce qui garantit un historique d'audit fiable pour chaque conteneur du terminal.

Le diagramme de classes montre la structure ; la machine à états montre les transitions autorisées sur un conteneur.

---

## Machine à états — Cycle de vie du conteneur

Ce diagramme encode les règles métier les plus importantes du parc à conteneurs.

Un conteneur commence en RECEIVED à son entrée au terminal. Après gate-in avec affectation d'un slot, il passe en IN_YARD. Une affectation navire le mène à ASSIGNED, puis LOADED s'il est chargé à bord, ou DISCHARGED s'il est déchargé d'un navire et retourné au parc. GATED_OUT est l'état de sortie définitive. La transition « re-entry » depuis GATED_OUT vers RECEIVED modélise une réentrée au terminal. Chaque flèche correspond à une opération validée par `transitionTo()` et génère un enregistrement Movement. Si un agent tente une transition interdite, le service lève une `InvalidOperationException`. C'est l'invariant de domaine qui protège l'intégrité du parc face aux erreurs de saisie.

Cette logique métier est persistée dans MySQL selon le principe « database per service ». Voici d'abord le schéma opérationnel.

---

## ERD — Base `port_logistics_operations`

Ce schéma entité-relation traduit le diagramme de classes en tables MySQL pour le cœur opérationnel.

La table `container` est au centre : elle référence `client` pour le propriétaire, `location_slot` pour la position dans le parc, et alimente la table `movement` en relation un-à-plusieurs — une ligne par action physique. La table `assignment` relie `container` et `vessel` pour les opérations de chargement et déchargement. Les clés étrangères garantissent l'intégrité référentielle, et des index sur `container_number`, `status` et `client_id` accélèrent les recherches de l'interface agent. Les horodatages comme `received_at` et `gated_out_at` permettent ensuite de calculer les KPIs de séjour et de rotation du parc dans `analytics-service`.

La planification des escales et l'ETA prédictif sont stockés dans une base séparée.

---

## ERD — Base `port_logistics_planning`

Ce second schéma appartient à `planning-service` et reste découplé des transactions du parc.

Il comprend deux tables en relation un-à-plusieurs. `vessel_schedule` stocke chaque escale planifiée avec la capacité TEU, les paramètres de navigation — distance, vitesse, météo, trafic — et le snapshot de la prédiction IA : `eta_predicted_hours`, `eta_confidence_score` et `eta_source`. `planned_load` enregistre les conteneurs prévus pour chaque escale avec leur valeur TEU, un pour un conteneur 20 pieds et deux pour un 40 pieds. Avant insertion, le service vérifie que la somme des TEU ne dépasse pas la capacité de l'escale. Ce schéma permet de conserver une trace de la prédiction utilisée au moment de la planification, en lien direct avec le module IA que nous avons vu dans les séquences.

---

## Transition vers l'architecture

Cette modélisation UML a guidé tout le développement de PortFlow : les cas d'utilisation ont défini le périmètre par rôle, les séquences et activités ont validé les flux critiques — authentification, gate-in, ETA — et les classes avec les schémas relationnels ont ancré le domaine dans le code JPA. Voyons maintenant comment cela se traduit dans l'architecture technique.

---

## Architecture technique

**Phrase à retenir :** *« Une seule porte d'entrée, des services séparés, une base par service. »*

**Chaîne à retenir (haut → bas) :**

| Couche | Composants |
|--------|------------|
| Client | React 19 + Vite (port 5173) |
| Entrée | API Gateway Spring Cloud (8080) + Eureka (8761) |
| Métier | auth, operations, planning, analytics (Spring Boot) + ai-eta (FastAPI) |
| Données | MySQL : auth / operations / planning (database per service) |

**Ce que vous dites au jury :**

Voici l'architecture technique de PortFlow. En haut, le client : le dashboard React avec Vite, sur le port 5173. Toutes les requêtes passent par une seule porte d'entrée, l'API Gateway Spring Cloud, sur le port 8080. La Gateway ne fait pas le métier : elle route vers le bon micro-service et valide le JWT.

À côté, Eureka, sur le port 8761, assure la découverte des services. Chaque micro-service s'enregistre auprès d'Eureka, et la Gateway les retrouve automatiquement. On n'a pas besoin de coder les adresses en dur.

Ensuite, la couche métier. Quatre services Spring Boot : auth-service pour l'authentification, operations-service pour le parc et les mouvements, planning-service pour les escales, et analytics-service pour les KPIs. Et un cinquième service à part : ai-eta-service, en Python FastAPI, pour la prédiction ETA. Operations et planning appellent ce service IA quand on a besoin d'une estimation d'arrivée.

En bas, le principe database per service : chaque service a sa propre base MySQL — auth, operations, planning. Analytics lit en lecture seule les bases operations et planning pour calculer les indicateurs, sans écrire dedans. Comme ça, chaque service reste indépendant et évolutif.

En résumé : React devant, Gateway au milieu, micro-services derrière, MySQL séparé par domaine, et l'IA en Python branchée sur operations et planning.

**Version ultra-courte (si le temps est serré) :**

> Architecture microservices. React parle uniquement à la Gateway. Eureka enregistre les services. Auth, operations, planning, analytics en Spring Boot, et l'IA en Python FastAPI. Chaque service a sa base MySQL. Analytics lit operations et planning en lecture seule.

**Transition :** Maintenant, je vous montre comment cette architecture se traduit dans l'interface et les résultats du modèle IA.

---

*Document généré pour la soutenance PortFlow — EMSI / Africa Corner (2025–2026).*
