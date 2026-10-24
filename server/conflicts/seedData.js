/**
 * Baseline Global Conflict & Turmoil Dataset + Multi-Agent Verification & 3-Agent Review Board Cases.
 *
 * Covers diverse conflict types (armed_conflict, protest, insurgency, political_crisis, border_tension),
 * scales (1–5), geographic coverages (point_city, metro_zone, provincial_corridor, multi_region, nationwide),
 * and durations (flash <7d, acute 7–30d, protracted 31–365d, entrenched >365d).
 */

export const CONFLICT_TAXONOMY = Object.freeze({
  types: {
    armed_conflict: {
      id: 'armed_conflict',
      label: 'Armed Conflict / War',
      color: '#ff2e4c',
      description:
        'Conventional state-on-state or high-intensity theater warfare involving artillery, airstrikes, and front-line maneuvers.',
    },
    protest: {
      id: 'protest',
      label: 'Protests & Civil Unrest',
      color: '#ff9f1c',
      description:
        'Mass demonstrations, labor strikes, student mobilization, road blockades, and civil disobedience.',
    },
    insurgency: {
      id: 'insurgency',
      label: 'Insurgency / Militia / Terror',
      color: '#c74bff',
      description:
        'Asymmetric guerrilla operations, non-state militia clashes, cartel violence, and targeted extremist attacks.',
    },
    political_crisis: {
      id: 'political_crisis',
      label: 'Political Turmoil / State Crisis',
      color: '#00d4ff',
      description:
        'Constitutional crises, disputed elections, states of emergency, coups, or institutional paralysis.',
    },
    border_tension: {
      id: 'border_tension',
      label: 'Border & Maritime Standoff',
      color: '#ffe600',
      description:
        'Militarized border standoffs, naval/coast-guard confrontations, airspace incursions, and hybrid blockades.',
    },
  },
  scales: {
    1: { level: 1, label: 'Scale 1 · Localized / Low', pillarKm: 45 },
    2: { level: 2, label: 'Scale 2 · Municipal / Moderate', pillarKm: 95 },
    3: { level: 3, label: 'Scale 3 · Regional / Significant', pillarKm: 170 },
    4: {
      level: 4,
      label: 'Scale 4 · High-Intensity / National',
      pillarKm: 270,
    },
    5: {
      level: 5,
      label: 'Scale 5 · Major Theater / Mass Crisis',
      pillarKm: 390,
    },
  },
  durations: {
    flash: {
      id: 'flash',
      label: 'Flash (< 7 days)',
      minDays: 0,
      maxDays: 6,
      rings: 1,
    },
    acute: {
      id: 'acute',
      label: 'Acute (7 – 30 days)',
      minDays: 7,
      maxDays: 30,
      rings: 1,
    },
    protracted: {
      id: 'protracted',
      label: 'Protracted (1 – 12 months)',
      minDays: 31,
      maxDays: 365,
      rings: 2,
    },
    entrenched: {
      id: 'entrenched',
      label: 'Entrenched (> 1 year)',
      minDays: 366,
      maxDays: 99999,
      rings: 3,
    },
  },
  coverageTypes: {
    point_city: 'Urban Center / Point (< 20 km)',
    metro_zone: 'Metropolitan Zone (20 – 60 km)',
    provincial_corridor: 'Provincial Corridor (60 – 150 km)',
    multi_region: 'Multi-Region Theater (150 – 400 km)',
    nationwide: 'Nationwide / Distributed Network',
  },
});

export const SEED_COUNTRIES_DATA = [
  {
    country_iso: 'UKR',
    country_name: 'Ukraine',
    update_date: '2026-10-23',
    overall_threat_level: 5,
    dominant_type: 'armed_conflict',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Ukraine (UKR)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 5 (Major Theater War)

### 1. Executive Situational Overview
High-intensity conventional warfare persists along the eastern and southern operational axes, accompanied by long-range unmanned aerial vehicle (UAV) and missile exchanges targeting energy infrastructure ahead of winter. The Donetsk logistics hub around Pokrovsk and Kupiansk in Kharkiv Oblast remain the primary ground combat focal points, while Black Sea grain corridor transit faces intermittent electronic warfare and naval mine hazards.

### 2. Active Conflict & Turmoil Areas Summary
- **Donetsk Eastern Front (Pokrovsk–Chasiv Yar Axis):** Continuous artillery, glide-bomb, and mechanized infantry engagements across a 165 km fortified corridor.
- **Kharkiv–Kupiansk Northern Sector:** Cross-border artillery shelling and tactical ground assaults near the Oskil River crossings.
- **Kyiv & Central Energy Grid Air Defense Zone:** Nightly long-range Shahed/Geran UAV waves intercepted over metropolitan Kyiv and critical thermal substations.
- **Odesa & Northwestern Black Sea Maritime Corridor:** Coastal air-defense alerts and commercial shipping security operations around Chornomorsk and Pivdennyi ports.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Approximately 3.7 million internally displaced persons (IDPs) remain registered nationwide. Rolling emergency voltage stabilizations are active across eastern oblasts following transformer damage. Civil society activity focuses on volunteer defense logistics and veterans' medical rehabilitation protests in western and central cities demanding faster procurement transparency.

### 4. Veracity & Multi-Agent Audit Notes
All four conflict zones were cross-verified against official General Staff operational briefings, IAEA energy grid monitoring reports, and independent OSINT satellite thermal anomalies (NASA FIRMS). No items required rejection; coverage radii were calibrated to match active artillery range envelopes.`,
    citations: [
      {
        title:
          'UkraineConflictUpdates: Operational Situation in Donetsk and Kharkiv Oblasts',
        source: 'Institute for the Study of War (ISW)',
        url: 'https://www.understandingwar.org/backgrounder/russian-offensive-campaign-assessment',
        published_at: '2026-10-23T06:30:00Z',
      },
      {
        title: 'Ukraine Conflict Humanitarian Snapshot & Energy Grid Impact',
        source: 'UN OCHA ReliefWeb',
        url: 'https://reliefweb.int/country/ukr',
        published_at: '2026-10-23T08:00:00Z',
      },
      {
        title: 'ACLED Ukraine Conflict Monitor & Frontline Event Data',
        source: 'ACLED',
        url: 'https://acleddata.com/ukraine-conflict-monitor/',
        published_at: '2026-10-23T05:15:00Z',
      },
    ],
    areas: [
      {
        id: 'ukr-donetsk-front',
        title: 'Donetsk Operational Front (Pokrovsk–Chasiv Yar)',
        region_name: 'Donetsk Oblast',
        lat: 48.282,
        lon: 37.176,
        conflict_type: 'armed_conflict',
        scale_level: 5,
        scale_label: 'Tier 5 · High-Intensity Mechanized & Artillery Theater',
        estimated_impact:
          '120+ daily tactical engagements; heavy infrastructure destruction',
        geographic_coverage_type: 'multi_region',
        coverage_radius_km: 145,
        coverage_area_km2: 66052,
        start_date: '2022-02-24',
        duration_days: 1702,
        duration_category: 'entrenched',
        description:
          'Primary kinetic frontline featuring continuous artillery duels, FPV drone saturation, glide-bomb strikes, and armored assaults along logistics arteries feeding Pokrovsk, Toretsk, and Chasiv Yar.',
        key_actors: ['Armed Forces of Ukraine (AFU)', 'Russian Armed Forces'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.98,
        citations: [
          {
            title: 'Russian Offensive Campaign Assessment — Donetsk Sector',
            source: 'ISW',
            url: 'https://www.understandingwar.org/backgrounder/russian-offensive-campaign-assessment',
            published_at: '2026-10-23T06:30:00Z',
          },
          {
            title: 'ACLED Ukraine Conflict Monitor',
            source: 'ACLED',
            url: 'https://acleddata.com/ukraine-conflict-monitor/',
            published_at: '2026-10-23T05:15:00Z',
          },
        ],
      },
      {
        id: 'ukr-kharkiv-kupiansk',
        title: 'Kupiansk–Oskil River Tactical Axis',
        region_name: 'Kharkiv Oblast',
        lat: 49.711,
        lon: 37.616,
        conflict_type: 'armed_conflict',
        scale_level: 4,
        scale_label: 'Tier 4 · Sustained Frontline Combat',
        estimated_impact:
          'Mandatory civilian evacuations across 35 settlements',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 85,
        coverage_area_km2: 22698,
        start_date: '2022-02-24',
        duration_days: 1702,
        duration_category: 'entrenched',
        description:
          'Intense positional combat and bridgehead interdiction along the Oskil River corridor east of Kharkiv.',
        key_actors: [
          'Armed Forces of Ukraine',
          'Russian Western Grouping of Forces',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.96,
        citations: [
          {
            title: 'Kharkiv Humanitarian Evacuation & Shelling Report',
            source: 'UN OCHA ReliefWeb',
            url: 'https://reliefweb.int/country/ukr',
            published_at: '2026-10-23T08:00:00Z',
          },
        ],
      },
      {
        id: 'ukr-kyiv-air-defense',
        title: 'Kyiv Metro Long-Range UAV & Energy Grid Interdiction',
        region_name: 'Kyiv Oblast',
        lat: 50.45,
        lon: 30.523,
        conflict_type: 'armed_conflict',
        scale_level: 3,
        scale_label: 'Tier 3 · Long-Range Air Defense & Infrastructure Strikes',
        estimated_impact:
          'Nightly air raid alerts; intermittent debris damage & grid load shedding',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 55,
        coverage_area_km2: 9503,
        start_date: '2022-10-10',
        duration_days: 1474,
        duration_category: 'entrenched',
        description:
          'Swarm UAV and cruise missile interdiction over the Kyiv metropolitan air defense umbrella targeting thermal power plants and electrical substations.',
        key_actors: [
          'Ukrainian Air Force Air Defense',
          'Russian Long-Range Aviation / UAV Units',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Reuters Ukraine Energy & Air Defense Coverage',
            source: 'Reuters',
            url: 'https://www.reuters.com/world/europe/ukraine/',
            published_at: '2026-10-23T07:10:00Z',
          },
        ],
      },
      {
        id: 'ukr-odesa-maritime',
        title: 'Odesa Port & Black Sea Grain Corridor Security Zone',
        region_name: 'Odesa Oblast',
        lat: 46.482,
        lon: 30.723,
        conflict_type: 'border_tension',
        scale_level: 3,
        scale_label: 'Tier 3 · Maritime Corridor & Port Strike Alert',
        estimated_impact:
          'Commercial bulk carrier escort & coastal missile defense',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 90,
        coverage_area_km2: 25446,
        start_date: '2023-07-17',
        duration_days: 1194,
        duration_category: 'entrenched',
        description:
          'Ballistic missile threats against Black Sea port grain silos in Odesa, Chornomorsk, and Danube river terminals alongside naval mine clearance operations.',
        key_actors: [
          'Ukrainian Navy',
          'Commercial Maritime Escort',
          'Russian Black Sea Forces',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.94,
        citations: [
          {
            title: 'Black Sea Maritime Corridor Security Update',
            source: 'Lloyd’s List / ReliefWeb',
            url: 'https://reliefweb.int/country/ukr',
            published_at: '2026-10-23T06:00:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'SDN',
    country_name: 'Sudan',
    update_date: '2026-10-23',
    overall_threat_level: 5,
    dominant_type: 'armed_conflict',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Sudan (SDN)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 5 (Nationwide Civil War & Humanitarian Emergency)

### 1. Executive Situational Overview
Fighting between the Sudanese Armed Forces (SAF) and the Rapid Support Forces (RSF) continues across the Khartoum tri-city capital region (Khartoum, Omdurman, Bahri), Al Jazirah agricultural belt, and North Darfur (El Fasher). Urban artillery exchanges, drone strikes, and siege conditions around El Fasher have created the world's largest internal displacement crisis.

### 2. Active Conflict & Turmoil Areas Summary
- **Khartoum–Omdurman–Bahri Tri-City Theater:** Urban combat along Nile bridges, armored thrusts in Bahri, and airstrikes on RSF staging points.
- **El Fasher & North Darfur Siege Corridor:** Heavy shelling affecting displacement camps (Zamzam) and intense clashes between SAF/Joint Darfur Forces and RSF siege units.
- **Al Jazirah & Sennar Agricultural Corridor:** Mobile militia raids, supply route interdictions, and mass civilian displacement across rural villages *(Reviewed & calibrated by 3-Agent Review Board)*.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Over 10.8 million people are internally displaced, with famine thresholds confirmed in parts of North Darfur. Grassroots Emergency Response Rooms (ERRs) run by civilian volunteers continue operating communal kitchens and clinics despite telecommunications blackouts.

### 4. Veracity & Multi-Agent Audit Notes
The Al Jazirah–Sennar item triggered a dispute between the Country Collector and Veracity Auditor regarding the exact geographic radius of active RSF incursions. The 3-Agent Review Board (\`case-sdn-jazirah-01\`) adjudicated the radius at 130 km (provincial corridor) based on UN OCHA displacement tracking.`,
    citations: [
      {
        title: 'Sudan Humanitarian Update & Displacement Tracking Matrix',
        source: 'UN OCHA / IOM',
        url: 'https://reliefweb.int/country/sdn',
        published_at: '2026-10-23T07:00:00Z',
      },
      {
        title: 'Sudan Situation Report: Khartoum and El Fasher Clashes',
        source: 'ACLED Situation Update',
        url: 'https://acleddata.com/conflict-watchlist/',
        published_at: '2026-10-23T04:45:00Z',
      },
    ],
    areas: [
      {
        id: 'sdn-khartoum-tricity',
        title: 'Khartoum–Omdurman–Bahri Tri-City Urban War Zone',
        region_name: 'Khartoum State',
        lat: 15.589,
        lon: 32.534,
        conflict_type: 'armed_conflict',
        scale_level: 5,
        scale_label: 'Tier 5 · Urban Siege & Artillery Warfare',
        estimated_impact:
          '3.5M+ displaced from capital metro; critical bridge & hospital damage',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 60,
        coverage_area_km2: 11309,
        start_date: '2023-04-15',
        duration_days: 1287,
        duration_category: 'entrenched',
        description:
          'Sustained urban combat across the Nile confluence separating Khartoum, Omdurman, and Khartoum North (Bahri), involving SAF air/artillery strikes and RSF mobile urban units.',
        key_actors: [
          'Sudanese Armed Forces (SAF)',
          'Rapid Support Forces (RSF)',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.97,
        citations: [
          {
            title: 'Sudan Humanitarian Update: Khartoum Operational Briefing',
            source: 'UN OCHA',
            url: 'https://reliefweb.int/country/sdn',
            published_at: '2026-10-23T07:00:00Z',
          },
        ],
      },
      {
        id: 'sdn-elfasher-darfur',
        title: 'El Fasher & Zamzam Camp Siege Theater',
        region_name: 'North Darfur',
        lat: 13.627,
        lon: 25.349,
        conflict_type: 'armed_conflict',
        scale_level: 5,
        scale_label: 'Tier 5 · Active Siege & Humanitarian Catastrophe',
        estimated_impact:
          '800,000+ civilians trapped under siege and artillery fire',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 115,
        coverage_area_km2: 41547,
        start_date: '2024-04-14',
        duration_days: 922,
        duration_category: 'entrenched',
        description:
          'Multi-directional siege of North Darfur’s capital El Fasher, with heavy shelling impacting residential districts and the adjacent Zamzam IDP camp.',
        key_actors: [
          'SAF',
          'Darfur Joint Forces',
          'Rapid Support Forces (RSF)',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.98,
        citations: [
          {
            title: 'Darfur Siege & Satellite Thermal Analysis',
            source: 'Yale Humanitarian Research Lab / ReliefWeb',
            url: 'https://reliefweb.int/country/sdn',
            published_at: '2026-10-23T06:20:00Z',
          },
        ],
      },
      {
        id: 'sdn-jazirah-sennar',
        title: 'Al Jazirah & Sennar Agricultural Corridor Clashes',
        region_name: 'Al Jazirah / Sennar States',
        lat: 14.401,
        lon: 33.519,
        conflict_type: 'insurgency',
        scale_level: 4,
        scale_label: 'Tier 4 · Mobile Militia Raids & Supply Interdiction',
        estimated_impact:
          'Widespread agricultural disruption & village displacement across East Jazirah',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 130,
        coverage_area_km2: 53092,
        start_date: '2023-12-15',
        duration_days: 1043,
        duration_category: 'entrenched',
        description:
          'Retaliatory militia raids and counter-offensives across Wad Madani and eastern Al Jazirah farming villages following command defections.',
        key_actors: [
          'RSF Mobile Columns',
          'SAF Eastern Command',
          'Local Community Defense',
        ],
        verification_status: 'BOARD_MODIFIED',
        veracity_score: 0.89,
        review_case_id: 'case-sdn-jazirah-01',
        citations: [
          {
            title: 'Escalation in East Al Jazirah Displacement Flash Update',
            source: 'IOM DTM Sudan',
            url: 'https://dtm.iom.int/sudan',
            published_at: '2026-10-23T05:00:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'FRA',
    country_name: 'France',
    update_date: '2026-10-23',
    overall_threat_level: 3,
    dominant_type: 'protest',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: France (FRA)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 3 (Coordinated Nationwide Labor & Fiscal Protests)

### 1. Executive Situational Overview
Major labor confederations (CGT, Solidaires, FSU) and student unions staged coordinated inter-professional strikes and street demonstrations across Paris, Lyon, Marseille, and Toulouse protesting austerity budget measures, public sector wage freezes, and regional rail privatization. While predominantly peaceful, sporadic clashes with CRS riot police occurred near Place de la République and peripheral port blockades in Marseille.

### 2. Active Conflict & Turmoil Areas Summary
- **Paris Metropolitan Austerity & Rail Strike March (Place de la Bastille → Nation):** Large-scale urban protest march accompanied by localized tear-gas deployments *(Crowd scale & classification adjudicated by 3-Agent Review Board)*.
- **Marseille Fos-sur-Mer Port & Refinery Picket Blockade:** Dockworkers and energy union members blocking freight terminal gates for the 9th consecutive day.
- **Lyon Part-Dieu & Rhône Transit Hub Sit-In:** Student and public hospital worker demonstration disrupting regional TER rail schedules.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Approximately 35% of regional TER trains and 4 lines of the Paris RATP commuter network experienced partial service reductions. Freight logistics at Fos-sur-Mer port saw a 48-hour container backlog.

### 4. Veracity & Multi-Agent Audit Notes
In \`case-fra-paris-01\`, the Country Collector initially proposed Scale 4 based on union organizer crowd claims of 180,000 in Paris. The Veracity Auditor flagged the discrepancy with Interior Ministry Prefecture figures (42,000). The 3-Agent Review Board voted 3–0 to set Scale to Tier 3 and document both union and Prefecture figures in the metadata.`,
    citations: [
      {
        title:
          'French Unions Stage Nationwide Strikes Over Budget & Public Sector Cuts',
        source: 'France 24',
        url: 'https://www.france24.com/en/france/',
        published_at: '2026-10-23T09:15:00Z',
      },
      {
        title:
          'Transport Disruptions Across Paris and Marseille as Strike Enters Second Week',
        source: 'Le Monde (English)',
        url: 'https://www.lemonde.fr/en/france/',
        published_at: '2026-10-23T08:40:00Z',
      },
    ],
    areas: [
      {
        id: 'fra-paris-protest',
        title: 'Paris Inter-Union Fiscal & Public Sector Mass Demonstration',
        region_name: 'Île-de-France (Paris)',
        lat: 48.867,
        lon: 2.363,
        conflict_type: 'protest',
        scale_level: 3,
        scale_label:
          'Tier 3 · Major Metropolitan Protest & Strike (42k–180k participants)',
        estimated_impact:
          '42,000 (Prefecture) to 180,000 (CGT) marchers; 18 arrests near Nation',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 22,
        coverage_area_km2: 1520,
        start_date: '2026-10-19',
        duration_days: 5,
        duration_category: 'flash',
        description:
          'Coordinated labor and student protest marching from Place de la République to Place de la Nation over the 2027 austerity budget bill, with intermittent CRS riot police cordons.',
        key_actors: [
          'CGT / Solidaires / FSU Unions',
          'Student Coalitions',
          'Paris Police Prefecture (CRS)',
        ],
        verification_status: 'BOARD_MODIFIED',
        veracity_score: 0.93,
        review_case_id: 'case-fra-paris-01',
        citations: [
          {
            title:
              'French Unions Stage Nationwide Strikes Over Budget & Public Sector Cuts',
            source: 'France 24',
            url: 'https://www.france24.com/en/france/',
            published_at: '2026-10-23T09:15:00Z',
          },
          {
            title: 'Paris March Turnout: Prefecture vs Union Figures',
            source: 'Le Monde',
            url: 'https://www.lemonde.fr/en/france/',
            published_at: '2026-10-23T08:40:00Z',
          },
        ],
      },
      {
        id: 'fra-marseille-port-strike',
        title: 'Marseille–Fos Port & Refinery Logistics Blockade',
        region_name: 'Bouches-du-Rhône (Provence-Alpes-Côte d’Azur)',
        lat: 43.396,
        lon: 4.945,
        conflict_type: 'protest',
        scale_level: 2,
        scale_label: 'Tier 2 · Industrial Port Picket & Rolling Blockade',
        estimated_impact: 'Container gate slowdowns & fuel depot picket lines',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 28,
        coverage_area_km2: 2463,
        start_date: '2026-10-15',
        duration_days: 9,
        duration_category: 'acute',
        description:
          'Maritime and petrochemical union workers maintaining rolling 24-hour pickets at Fos-sur-Mer container and LNG terminals.',
        key_actors: [
          'CGT Port & Docks Federation',
          'Grand Port Maritime de Marseille',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Marseille-Fos Port Terminal Strikes Continue',
            source: 'France 24',
            url: 'https://www.france24.com/en/france/',
            published_at: '2026-10-23T07:50:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'MMR',
    country_name: 'Myanmar',
    update_date: '2026-10-23',
    overall_threat_level: 5,
    dominant_type: 'armed_conflict',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Myanmar (MMR)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 5 (Multi-Front Civil War & Insurgency)

### 1. Executive Situational Overview
Anti-junta resistance coalitions—including People's Defense Forces (PDF) under the National Unity Government (NUG) and ethnic armed organizations (Three Brotherhood Alliance, KIA, AA)—maintain offensive pressure across Mandalay Region, Northern Shan State, Rakhine State, and Sagaing. The State Administration Council (SAC) military relies heavily on retaliatory airstrikes and artillery bombardments on contested towns.

### 2. Active Conflict & Turmoil Areas Summary
- **Mandalay–Pyin Oo Lwin Highland Approach:** Clashes between MDY-PDF/TNLA forces and SAC garrison perimeters guarding central Myanmar's command academies.
- **Rakhine State Coastal & Ann Pass Corridor:** Arakan Army (AA) siege operations around Western Command headquarters at Ann and southern Rakhine townships.
- **Sagaing–Magway Dry Zone Resistance Belt:** Daily counter-insurgency raids, village burnings, and PDF ambushes along Irrawaddy and Chindwin supply roads *(Reviewed by 3-Agent Review Board)*.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Over 3.4 million people are displaced nationwide. Severe telecommunications and internet blackouts affect more than 80 townships in Sagaing, Kachin, and Rakhine states.

### 4. Veracity & Multi-Agent Audit Notes
In \`case-mmr-sagaing-01\`, an uncorroborated Telegram report claiming a jet shootdown in Sagaing was flagged by the Veracity Auditor. The 3-Agent Review Board modified the Sagaing entry to retain verified ground clashes and airstrikes while removing the unverified aircraft downing claim.`,
    citations: [
      {
        title: 'Myanmar Humanitarian Update & Armed Clash Monitoring',
        source: 'UN OCHA Myanmar',
        url: 'https://reliefweb.int/country/mmr',
        published_at: '2026-10-23T06:00:00Z',
      },
      {
        title: 'The Irrawaddy — Conflict & Resistance Coverage Across Myanmar',
        source: 'The Irrawaddy',
        url: 'https://www.irrawaddy.com/news/burma/',
        published_at: '2026-10-23T05:30:00Z',
      },
    ],
    areas: [
      {
        id: 'mmr-mandalay-shan',
        title: 'Northern Shan–Mandalay Corridor (Pyin Oo Lwin Axis)',
        region_name: 'Mandalay / Northern Shan State',
        lat: 22.035,
        lon: 96.469,
        conflict_type: 'armed_conflict',
        scale_level: 5,
        scale_label: 'Tier 5 · Multi-Brigade Resistance Offensive & Airstrikes',
        estimated_impact:
          'Strategic highway closures & heavy artillery exchanges',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 110,
        coverage_area_km2: 38013,
        start_date: '2023-10-27',
        duration_days: 1092,
        duration_category: 'entrenched',
        description:
          'Post-Operation 1027 Phase II clashes along the Mandalay–Lashio trade corridor with SAC airstrikes targeting TNLA and MDY-PDF positions.',
        key_actors: ['TNLA', 'Mandalay PDF', 'Myanmar Military (SAC)'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.96,
        citations: [
          {
            title: 'Clashes Intensify Along Mandalay-Shan Border Axis',
            source: 'The Irrawaddy',
            url: 'https://www.irrawaddy.com/news/burma/',
            published_at: '2026-10-23T05:30:00Z',
          },
        ],
      },
      {
        id: 'mmr-rakhine-ann',
        title: 'Rakhine State Western Command (Ann Pass & Coastal Zone)',
        region_name: 'Rakhine State',
        lat: 19.782,
        lon: 94.028,
        conflict_type: 'armed_conflict',
        scale_level: 4,
        scale_label: 'Tier 4 · Regional Command Siege & Naval Bombardment',
        estimated_impact:
          '15 of 17 Rakhine townships contested or controlled by AA',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 120,
        coverage_area_km2: 45238,
        start_date: '2023-11-13',
        duration_days: 1075,
        duration_category: 'entrenched',
        description:
          'Arakan Army offensive operations surrounding the strategic Ann mountain pass connecting Rakhine State to Magway Region.',
        key_actors: ['Arakan Army (AA)', 'Myanmar Military Western Command'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Rakhine State Conflict & Humanitarian Access Report',
            source: 'UN OCHA ReliefWeb',
            url: 'https://reliefweb.int/country/mmr',
            published_at: '2026-10-23T06:00:00Z',
          },
        ],
      },
      {
        id: 'mmr-sagaing-dryzone',
        title: 'Sagaing–Chindwin Basin Guerrilla & Airstrike Belt',
        region_name: 'Sagaing Region',
        lat: 22.108,
        lon: 95.132,
        conflict_type: 'insurgency',
        scale_level: 4,
        scale_label:
          'Tier 4 · Widespread Guerrilla Warfare & Aerial Bombardment',
        estimated_impact: '1.2M+ IDPs in Sagaing alone; frequent village raids',
        geographic_coverage_type: 'multi_region',
        coverage_radius_km: 135,
        coverage_area_km2: 57255,
        start_date: '2021-05-05',
        duration_days: 1997,
        duration_category: 'entrenched',
        description:
          'Persistent asymmetric warfare between local People’s Defense Forces (PDF) and SAC armored riverine convoys and air units.',
        key_actors: [
          'Sagaing Local PDFs (NUG)',
          'Myanmar Military (SAC) & Pyu Saw Htee',
        ],
        verification_status: 'BOARD_MODIFIED',
        veracity_score: 0.91,
        review_case_id: 'case-mmr-sagaing-01',
        citations: [
          {
            title: 'Sagaing Airstrikes and Displacement Monitoring',
            source: 'UN OCHA Myanmar',
            url: 'https://reliefweb.int/country/mmr',
            published_at: '2026-10-23T06:00:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'KEN',
    country_name: 'Kenya',
    update_date: '2026-10-23',
    overall_threat_level: 3,
    dominant_type: 'protest',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Kenya (KEN)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 3 (Civic Anti-Corruption Mobilization & Border Security)

### 1. Executive Situational Overview
Youth-led civic coalitions ("Gen-Z" digital organizers) and healthcare/university unions staged renewed demonstrations in Nairobi’s Central Business District (CBD) and Mombasa demanding public debt audit transparency, healthcare funding reforms, and accountability for prior police excesses. Separately, Kenyan security forces remain on heightened counter-insurgency alert in Lamu and Garissa counties along the Somali border.

### 2. Active Conflict & Turmoil Areas Summary
- **Nairobi CBD & Parliament Approaches Protest:** Decentralized youth marches along Moi Avenue and Uhuru Highway met by anti-riot water cannon and tear-gas cordons *(Reviewed by 3-Agent Review Board)*.
- **Lamu–Boni Forest Counter-Insurgency Corridor:** Multi-agency security patrols following roadside IED incidents near the Somalia border.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Major commuter arteries into Nairobi CBD experienced intermittent closures for 6 hours. Kenya National Commission on Human Rights (KNCHR) deployed observers to monitor police conduct and arbitrary detentions.

### 4. Veracity & Multi-Agent Audit Notes
In \`case-ken-nairobi-01\`, the Country Collector classified the Nairobi protests as \`political_crisis\` at Scale 4. The Veracity Auditor argued that Parliament remained in session and the events fit \`protest\` at Scale 3. The 3-Agent Review Board voted 3–0 to classify the event as \`protest\` (Scale 3, Flash duration).`,
    citations: [
      {
        title:
          'Nairobi CBD Protests: Police Deploy Along Parliament Road Amid Youth March',
        source: 'Daily Nation / AfricaNews',
        url: 'https://www.africanews.com/country/kenya/',
        published_at: '2026-10-23T08:20:00Z',
      },
      {
        title:
          'KNCHR Statement on Civic Demonstrations and Public Order in Kenya',
        source: 'ReliefWeb / KNCHR',
        url: 'https://reliefweb.int/country/ken',
        published_at: '2026-10-23T07:15:00Z',
      },
    ],
    areas: [
      {
        id: 'ken-nairobi-cbd-protest',
        title: 'Nairobi CBD Civic Accountability & Healthcare Funding Protest',
        region_name: 'Nairobi County',
        lat: -1.286,
        lon: 36.817,
        conflict_type: 'protest',
        scale_level: 3,
        scale_label: 'Tier 3 · Major Urban Civic Mobilization',
        estimated_impact:
          'Thousands of demonstrators across Nairobi CBD; temporary highway closures',
        geographic_coverage_type: 'point_city',
        coverage_radius_km: 18,
        coverage_area_km2: 1017,
        start_date: '2026-10-20',
        duration_days: 4,
        duration_category: 'flash',
        description:
          'Youth-led civic demonstrations and public university/health worker marches in central Nairobi calling for fiscal transparency and police accountability.',
        key_actors: [
          'Youth Civic Coalitions',
          'Public Sector Unions',
          'National Police Service',
        ],
        verification_status: 'BOARD_MODIFIED',
        veracity_score: 0.94,
        review_case_id: 'case-ken-nairobi-01',
        citations: [
          {
            title: 'Nairobi CBD Protests: Police Deploy Along Parliament Road',
            source: 'AfricaNews',
            url: 'https://www.africanews.com/country/kenya/',
            published_at: '2026-10-23T08:20:00Z',
          },
        ],
      },
      {
        id: 'ken-lamu-border',
        title: 'Lamu–Garissa Boni Forest Counter-Insurgency Zone',
        region_name: 'Lamu / Garissa Counties',
        lat: -1.983,
        lon: 40.852,
        conflict_type: 'insurgency',
        scale_level: 2,
        scale_label: 'Tier 2 · Rural Counter-Insurgency & IED Interdiction',
        estimated_impact: 'Security escorts required on Garsen–Lamu highway',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 65,
        coverage_area_km2: 13273,
        start_date: '2026-06-01',
        duration_days: 145,
        duration_category: 'protracted',
        description:
          'Kenyan Defense Forces (KDF) Operation Amani Boni clearance patrols countering cross-border Al-Shabaab militant cells.',
        key_actors: ['Kenya Defence Forces (KDF)', 'Al-Shabaab Border Cells'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.92,
        citations: [
          {
            title:
              'Security Operations Intensify in Lamu and Garissa Border Corridor',
            source: 'AfricaNews',
            url: 'https://www.africanews.com/country/kenya/',
            published_at: '2026-10-23T06:00:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'HTI',
    country_name: 'Haiti',
    update_date: '2026-10-23',
    overall_threat_level: 4,
    dominant_type: 'insurgency',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Haiti (HTI)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 4 (Armed Gang Coalition Insurgency & State Emergency)

### 1. Executive Situational Overview
The Viv Ansanm armed gang coalition continues coordinated armed assaults across metropolitan Port-au-Prince (Tabarre, Solino, Carrefour) and the Artibonite Valley agricultural highway. The Haitian National Police (PNH), supported by the Multinational Security Support (MSS) mission, is conducting armored clearance operations around Toussaint Louverture International Airport and the National Port Authority.

### 2. Active Conflict & Turmoil Areas Summary
- **Port-au-Prince Metropolitan Security Perimeter:** Intense automatic weapons fire and armored PNH/MSS counter-gang sweeps in Solino, Delmas, and Tabarre.
- **Artibonite Department Highway 1 Corridor (Pont-Sondé / Petite-Rivière):** Armed gang extortion checkpoints and rural raids disrupting rice farming and northern food transport.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Over 700,000 internally displaced residents are sheltering in makeshift school sites across Port-au-Prince. Commercial aviation and maritime container offloading operate under fortified military perimeter protection.

### 4. Veracity & Multi-Agent Audit Notes
Both conflict zones were directly corroborated by UN BINUH security reports and IOM Haiti displacement alerts; the Veracity Auditor confirmed a 0.96 veracity score.`,
    citations: [
      {
        title: 'Haiti Emergency Situation Report: Port-au-Prince & Artibonite',
        source: 'UN OCHA ReliefWeb',
        url: 'https://reliefweb.int/country/hti',
        published_at: '2026-10-23T07:30:00Z',
      },
    ],
    areas: [
      {
        id: 'hti-port-au-prince',
        title: 'Port-au-Prince Metropolitan Gang Insurgency & MSS Clearance',
        region_name: 'Ouest Department',
        lat: 18.547,
        lon: -72.339,
        conflict_type: 'insurgency',
        scale_level: 4,
        scale_label: 'Tier 4 · Urban Armed Coalition Warfare & State Emergency',
        estimated_impact: '~80% of capital metro contested; 700k+ displaced',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 32,
        coverage_area_km2: 3216,
        start_date: '2024-02-29',
        duration_days: 968,
        duration_category: 'entrenched',
        description:
          'Urban firefights between the Viv Ansanm armed gang coalition and joint Haitian National Police (PNH) / Multinational Security Support (MSS) forces.',
        key_actors: [
          'Haitian National Police (PNH)',
          'MSS Mission',
          'Viv Ansanm Coalition',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.97,
        citations: [
          {
            title: 'Haiti Emergency Situation Report',
            source: 'UN OCHA ReliefWeb',
            url: 'https://reliefweb.int/country/hti',
            published_at: '2026-10-23T07:30:00Z',
          },
        ],
      },
      {
        id: 'hti-artibonite-valley',
        title: 'Artibonite Valley Agricultural Corridor Armed Raids',
        region_name: 'Artibonite Department',
        lat: 19.146,
        lon: -72.688,
        conflict_type: 'insurgency',
        scale_level: 3,
        scale_label: 'Tier 3 · Rural Armed Raids & Highway Interdiction',
        estimated_impact:
          'Disruption of national rice basket & Route Nationale 1',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 48,
        coverage_area_km2: 7238,
        start_date: '2024-10-03',
        duration_days: 751,
        duration_category: 'entrenched',
        description:
          'Armed attacks by the Gran Grif gang on Pont-Sondé and neighboring Artibonite Valley towns.',
        key_actors: ['Gran Grif Gang', 'Haitian National Police (PNH)'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Artibonite Displacement & Security Update',
            source: 'IOM / ReliefWeb',
            url: 'https://reliefweb.int/country/hti',
            published_at: '2026-10-23T06:00:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'ISR',
    country_name: 'Israel & Palestinian Territories',
    update_date: '2026-10-23',
    overall_threat_level: 5,
    dominant_type: 'armed_conflict',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Israel & Palestinian Territories (ISR)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 5 (Multi-Front Armed Conflict & Civic Demonstrations)

### 1. Executive Situational Overview
High-intensity military operations and security alerts persist across the Gaza Strip, the northern Israel–Lebanon border sector, and the West Bank, alongside large weekly civic demonstrations in Tel Aviv demanding hostage release agreements and ceasefire arrangements.

### 2. Active Conflict & Turmoil Areas Summary
- **Gaza Strip Operational Theater:** Ongoing IDF ground and aerial operations, humanitarian aid corridor bottlenecks, and asymmetric militant clashes in northern and central Gaza.
- **Northern Border / Blue Line Sector (Upper Galilee):** Cross-border rocket/anti-tank missile alerts, UAV interceptions, and artillery exchanges along the Israel–Lebanon frontier.
- **Tel Aviv Kaplan Street / Hostage Square Mass Demonstration:** Tens of thousands of citizens rallying in central Tel Aviv calling for a comprehensive hostage and diplomatic settlement.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Severe humanitarian crisis and displacement across the Gaza Strip; northern border communities remain partially evacuated; weekly mass civic mobilization in Tel Aviv and Jerusalem.

### 4. Veracity & Multi-Agent Audit Notes
All three distinct operational and civic zones passed direct veracity verification (score 0.97) with multi-source corroboration from UN OCHA oPt and international wire services.`,
    citations: [
      {
        title: 'Hostilities in the Gaza Strip and Israel — Flash Update',
        source: 'UN OCHA oPt',
        url: 'https://www.ochaopt.org/',
        published_at: '2026-10-23T07:00:00Z',
      },
      {
        title: 'Middle East Conflict & Diplomatic Updates',
        source: 'Reuters Middle East',
        url: 'https://www.reuters.com/world/middle-east/',
        published_at: '2026-10-23T08:10:00Z',
      },
    ],
    areas: [
      {
        id: 'isr-gaza-theater',
        title: 'Gaza Strip High-Intensity Military & Humanitarian Theater',
        region_name: 'Gaza Strip',
        lat: 31.416,
        lon: 34.333,
        conflict_type: 'armed_conflict',
        scale_level: 5,
        scale_label: 'Tier 5 · High-Intensity Urban Warfare & Siege Crisis',
        estimated_impact:
          '1.9M+ displaced; critical infrastructure & medical system collapse',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 42,
        coverage_area_km2: 5541,
        start_date: '2023-10-07',
        duration_days: 1112,
        duration_category: 'entrenched',
        description:
          'Sustained air and ground operations in northern and central Gaza alongside severe humanitarian supply constraints.',
        key_actors: ['Israel Defense Forces (IDF)', 'Hamas / PIJ Armed Wings'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.98,
        citations: [
          {
            title: 'UN OCHA oPt Flash Update',
            source: 'UN OCHA',
            url: 'https://www.ochaopt.org/',
            published_at: '2026-10-23T07:00:00Z',
          },
        ],
      },
      {
        id: 'isr-northern-front',
        title: 'Upper Galilee & Blue Line Cross-Border Sector',
        region_name: 'Northern District / South Lebanon Frontier',
        lat: 33.082,
        lon: 35.452,
        conflict_type: 'armed_conflict',
        scale_level: 4,
        scale_label: 'Tier 4 · Cross-Border Artillery, UAV & Air Strikes',
        estimated_impact:
          'Evacuated border towns & daily air-defense interceptions',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 65,
        coverage_area_km2: 13273,
        start_date: '2023-10-08',
        duration_days: 1111,
        duration_category: 'entrenched',
        description:
          'Cross-border kinetic exchanges, UAV interceptions, and artillery strikes along the Israel–Lebanon Blue Line corridor.',
        key_actors: ['Israel Defense Forces (IDF)', 'Hezbollah'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.96,
        citations: [
          {
            title: 'Northern Frontier Security & UNIFIL Sector Report',
            source: 'Reuters Middle East',
            url: 'https://www.reuters.com/world/middle-east/',
            published_at: '2026-10-23T08:10:00Z',
          },
        ],
      },
      {
        id: 'isr-telaviv-protest',
        title: 'Tel Aviv Hostage Square & Kaplan Street Civic Rally',
        region_name: 'Tel Aviv District',
        lat: 32.075,
        lon: 34.787,
        conflict_type: 'protest',
        scale_level: 3,
        scale_label: 'Tier 3 · Mass Civic Demonstration',
        estimated_impact:
          '50,000+ demonstrators; Ayalon Highway temporary blockades',
        geographic_coverage_type: 'point_city',
        coverage_radius_km: 16,
        coverage_area_km2: 804,
        start_date: '2023-10-14',
        duration_days: 1105,
        duration_category: 'entrenched',
        description:
          'Mass civic demonstrations in central Tel Aviv demanding a hostage return deal and government accountability.',
        key_actors: [
          'Hostages and Missing Families Forum',
          'Civic Protest Movements',
          'Israel Police',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.96,
        citations: [
          {
            title: 'Tel Aviv Mass Rallies Call for Hostage Deal',
            source: 'Reuters',
            url: 'https://www.reuters.com/world/middle-east/',
            published_at: '2026-10-23T08:10:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'COD',
    country_name: 'Democratic Republic of the Congo',
    update_date: '2026-10-23',
    overall_threat_level: 5,
    dominant_type: 'armed_conflict',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: DR Congo (COD)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 5 (Eastern DRC Armed Conflict & Militia Insurgency)

### 1. Executive Situational Overview
Heavy fighting continues in North Kivu and South Kivu provinces between the Congolese Armed Forces (FARDC)/Wazalendo coalition and M23 rebels around Goma's northern and western approaches (Sake, Masisi, Lubero). Further north in Ituri and Beni, Allied Democratic Forces (ADF) and CODECO militias continue asymmetric attacks on civilian villages and gold-mining corridors.

### 2. Active Conflict & Turmoil Areas Summary
- **North Kivu (Goma–Sake–Masisi Corridor):** Artillery and mechanized clashes between M23 and FARDC/SAMIDRC forces threatening Goma's supply arteries.
- **Beni–Ituri ADF & CODECO Insurgency Belt:** Asymmetric militia raids on rural agricultural and artisanal mining communities.

### 3. Civil Society, Humanitarian & Infrastructure Impact
More than 7.2 million people are internally displaced in eastern DRC, with Lushagala and Bulengo displacement camps on Goma's outskirts facing acute overcrowding and cholera risks.

### 4. Veracity & Multi-Agent Audit Notes
Both conflict zones were verified directly against UN OCHA DRC and MONUSCO daily briefings with a 0.97 veracity score.`,
    citations: [
      {
        title: 'DR Congo: North Kivu & Ituri Humanitarian Situation Report',
        source: 'UN OCHA ReliefWeb',
        url: 'https://reliefweb.int/country/cod',
        published_at: '2026-10-23T06:45:00Z',
      },
    ],
    areas: [
      {
        id: 'cod-north-kivu-goma',
        title: 'Goma–Sake–Masisi M23 Frontline Corridor',
        region_name: 'North Kivu Province',
        lat: -1.658,
        lon: 29.045,
        conflict_type: 'armed_conflict',
        scale_level: 5,
        scale_label: 'Tier 5 · Regional Artillery & Mechanized Frontline',
        estimated_impact:
          '2.8M+ displaced in North Kivu; Goma supply roads cut',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 95,
        coverage_area_km2: 28352,
        start_date: '2022-03-28',
        duration_days: 1670,
        duration_category: 'entrenched',
        description:
          'Heavy artillery exchanges and hilltop battles around Sake, Masisi, and Lubero between M23 forces and FARDC/Wazalendo units.',
        key_actors: [
          'FARDC & Wazalendo Coalition',
          'M23 Rebel Movement',
          'SAMIDRC',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.97,
        citations: [
          {
            title: 'North Kivu Displacement & Clashes Update',
            source: 'UN OCHA DRC',
            url: 'https://reliefweb.int/country/cod',
            published_at: '2026-10-23T06:45:00Z',
          },
        ],
      },
      {
        id: 'cod-ituri-beni',
        title: 'Ituri–Beni ADF & CODECO Militia Insurgency Zone',
        region_name: 'Ituri / Grand Nord Kivu',
        lat: 1.564,
        lon: 30.251,
        conflict_type: 'insurgency',
        scale_level: 4,
        scale_label: 'Tier 4 · Asymmetric Militia Attacks & Displacement',
        estimated_impact:
          'Frequent village raids & displacement of 1.7M residents in Ituri',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 110,
        coverage_area_km2: 38013,
        start_date: '2019-10-30',
        duration_days: 2550,
        duration_category: 'entrenched',
        description:
          'Guerrilla attacks by ADF and CODECO armed groups targeting rural communities and joint FARDC–UPDF Operation Shujaa patrols.',
        key_actors: [
          'FARDC / UPDF (Operation Shujaa)',
          'ADF',
          'CODECO Militia',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Ituri Province Humanitarian & Security Snapshot',
            source: 'UN OCHA ReliefWeb',
            url: 'https://reliefweb.int/country/cod',
            published_at: '2026-10-23T06:45:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'PHL',
    country_name: 'Philippines',
    update_date: '2026-10-23',
    overall_threat_level: 3,
    dominant_type: 'border_tension',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Philippines (PHL)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 3 (West Philippine Sea Maritime Standoff & Mindanao Counter-Insurgency)

### 1. Executive Situational Overview
Maritime tensions persist in the West Philippine Sea (South China Sea) around Scarborough Shoal (Bajo de Masinloc) and Sabina/Second Thomas Shoals as Philippine Coast Guard (PCG) and Bureau of Fisheries vessels conduct resupply patrols amidst Chinese Coast Guard (CCG) shadowing and water-cannon maneuvers. In Mindanao, the Armed Forces of the Philippines (AFP) continues localized operations against remaining Dawlah Islamiyah and NPA cells.

### 2. Active Conflict & Turmoil Areas Summary
- **Scarborough & Sabina Shoal Maritime Exclusive Economic Zone (EEZ):** Coast guard confrontation, dangerous blocking maneuvers, and maritime domain awareness patrols *(Taxonomy & scale adjudicated by 3-Agent Review Board)*.
- **Central Mindanao (Maguindanao del Sur) Security Operations:** AFP counter-insurgency patrols targeting remaining Dawlah Islamiyah splinters.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Filipino artisanal fisherfolk alliances in Zambales and Palawan staged coastal solidarity flotillas demanding unimpeded access to traditional fishing grounds.

### 4. Veracity & Multi-Agent Audit Notes
In \`case-phl-wps-01\`, the Country Collector labeled the Scarborough Shoal water-cannon incident as \`armed_conflict\`. The Veracity Auditor objected that no kinetic weapons were fired and recommended \`border_tension\`. The 3-Agent Review Board voted 3–0 to reclassify it as \`border_tension\` at Scale 3.`,
    citations: [
      {
        title:
          'Philippine Coast Guard Reports Maritime Confrontation in West Philippine Sea',
        source: 'Inquirer / Reuters Asia',
        url: 'https://www.reuters.com/world/asia-pacific/',
        published_at: '2026-10-23T04:20:00Z',
      },
    ],
    areas: [
      {
        id: 'phl-wps-scarborough',
        title: 'West Philippine Sea (Scarborough & Sabina Shoal Maritime Zone)',
        region_name: 'West Philippine Sea EEZ',
        lat: 15.148,
        lon: 117.758,
        conflict_type: 'border_tension',
        scale_level: 3,
        scale_label: 'Tier 3 · Coast Guard & Naval Maritime Standoff',
        estimated_impact:
          'Vessel radar lock/water-cannon incidents; fisherfolk exclusion zone',
        geographic_coverage_type: 'multi_region',
        coverage_radius_km: 160,
        coverage_area_km2: 80424,
        start_date: '2023-08-05',
        duration_days: 1175,
        duration_category: 'entrenched',
        description:
          'Maritime confrontation between Philippine Coast Guard / BFAR resupply vessels and Chinese Coast Guard / maritime militia ships around contested shoals.',
        key_actors: [
          'Philippine Coast Guard (PCG)',
          'Chinese Coast Guard (CCG)',
        ],
        verification_status: 'BOARD_MODIFIED',
        veracity_score: 0.96,
        review_case_id: 'case-phl-wps-01',
        citations: [
          {
            title:
              'Philippine Coast Guard Reports Maritime Confrontation in West Philippine Sea',
            source: 'Reuters Asia',
            url: 'https://www.reuters.com/world/asia-pacific/',
            published_at: '2026-10-23T04:20:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'VEN',
    country_name: 'Venezuela',
    update_date: '2026-10-23',
    overall_threat_level: 3,
    dominant_type: 'political_crisis',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Venezuela (VEN)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 3 (Institutional Political Crisis & Civic Unrest)

### 1. Executive Situational Overview
Institutional polarization, opposition demonstrations, and public-sector teacher/pensioner protests continue across Caracas, Maracaibo, and Valencia amid ongoing disputes over electoral transparency, political detentions, and currency depreciation.

### 2. Active Conflict & Turmoil Areas Summary
- **Caracas Chacao & Petare Civic & Political Mobilization:** Opposition rallies, university assemblies, and heavy Bolivarian National Guard (GNB) security deployments *(Adjudicated by 3-Agent Review Board)*.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Human rights NGOs (Foro Penal, PROVEA) continue documenting detentions and restrictions on civic assembly, while fuel and electrical grid rationing persists in western states (Zulia, Táchira).

### 4. Veracity & Multi-Agent Audit Notes
Reviewed in \`case-ven-caracas-01\` to distinguish between institutional \`political_crisis\` and acute street \`protest\` metrics.`,
    citations: [
      {
        title: 'Venezuela Political Crisis & Human Rights Monitoring Report',
        source: 'UN OHCHR / ReliefWeb',
        url: 'https://reliefweb.int/country/ven',
        published_at: '2026-10-23T05:00:00Z',
      },
    ],
    areas: [
      {
        id: 'ven-caracas-crisis',
        title: 'Caracas Metropolitan Political Turmoil & Civic Assemblies',
        region_name: 'Capital District / Miranda',
        lat: 10.481,
        lon: -66.903,
        conflict_type: 'political_crisis',
        scale_level: 3,
        scale_label: 'Tier 3 · Institutional Crisis & Security Crackdown',
        estimated_impact:
          'Heightened GNB checkpoints; opposition & labor demonstrations',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 35,
        coverage_area_km2: 3848,
        start_date: '2024-07-28',
        duration_days: 817,
        duration_category: 'entrenched',
        description:
          'Ongoing political standoff, judicial/electoral disputes, and civic rallies by university students, human rights groups, and public-sector unions in Caracas.',
        key_actors: [
          'Venezuelan Opposition Coalition',
          'Bolivarian National Guard (GNB)',
          'Foro Penal',
        ],
        verification_status: 'BOARD_APPROVED',
        veracity_score: 0.92,
        review_case_id: 'case-ven-caracas-01',
        citations: [
          {
            title: 'Venezuela Political & Humanitarian Situation Update',
            source: 'ReliefWeb',
            url: 'https://reliefweb.int/country/ven',
            published_at: '2026-10-23T05:00:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'YEM',
    country_name: 'Yemen',
    update_date: '2026-10-23',
    overall_threat_level: 4,
    dominant_type: 'border_tension',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Yemen (YEM)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 4 (Red Sea Maritime Interdiction & Marib Frontline Clashes)

### 1. Executive Situational Overview
Ansar Allah (Houthi) forces maintain anti-ship missile and unmanned surface/aerial drone operations in the southern Red Sea and Bab el-Mandeb Strait, prompting US/UK coalition preemptive strikes against radar and launch sites in Hodeidah. Internally, intermittent artillery and ground skirmishes persist along the Marib and Taiz frontlines.

### 2. Active Conflict & Turmoil Areas Summary
- **Hodeidah & Bab el-Mandeb Red Sea Maritime Corridor:** Anti-ship ballistic/UAV launches and coalition counter-strikes along the Red Sea coast.
- **Marib–Taiz Internal Frontline Belt:** Ground skirmishes between Houthi forces and Presidential Leadership Council (PLC) aligned brigades.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Over 18.2 million Yemenis require humanitarian assistance; Red Sea shipping insurance surcharges continue impacting food and fuel import costs through Hodeidah and Aden.`,
    citations: [
      {
        title: 'Yemen Humanitarian Update & Red Sea Maritime Security',
        source: 'UN OCHA Yemen',
        url: 'https://reliefweb.int/country/yem',
        published_at: '2026-10-23T06:30:00Z',
      },
    ],
    areas: [
      {
        id: 'yem-red-sea-hodeidah',
        title: 'Hodeidah & Bab el-Mandeb Red Sea Maritime Strike Corridor',
        region_name: 'Al Hudaydah / Bab el-Mandeb',
        lat: 14.797,
        lon: 42.954,
        conflict_type: 'border_tension',
        scale_level: 4,
        scale_label: 'Tier 4 · Maritime Chokepoint Interdiction & Airstrikes',
        estimated_impact:
          'Global Red Sea shipping rerouting & coastal radar strikes',
        geographic_coverage_type: 'multi_region',
        coverage_radius_km: 150,
        coverage_area_km2: 70685,
        start_date: '2023-11-19',
        duration_days: 1069,
        duration_category: 'entrenched',
        description:
          'Anti-ship missile/drone attacks on commercial shipping lanes in the Bab el-Mandeb corridor and coalition airstrikes on coastal launch infrastructure.',
        key_actors: [
          'Ansar Allah (Houthis)',
          'US CENTCOM / Operation Prosperity Guardian',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.97,
        citations: [
          {
            title: 'Red Sea Maritime Security & Yemen Update',
            source: 'UN OCHA ReliefWeb',
            url: 'https://reliefweb.int/country/yem',
            published_at: '2026-10-23T06:30:00Z',
          },
        ],
      },
      {
        id: 'yem-marib-taiz',
        title: 'Marib–Taiz Internal Ground Frontline',
        region_name: 'Marib / Taiz Governorates',
        lat: 15.462,
        lon: 45.325,
        conflict_type: 'armed_conflict',
        scale_level: 3,
        scale_label: 'Tier 3 · Positional Artillery & Ground Skirmishes',
        estimated_impact: 'Sporadic shelling near IDP hosting sites in Marib',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 80,
        coverage_area_km2: 20106,
        start_date: '2015-03-26',
        duration_days: 4229,
        duration_category: 'entrenched',
        description:
          'Positional ground clashes and drone reconnaissance along the Marib and Taiz confrontation lines.',
        key_actors: [
          'Presidential Leadership Council (PLC) Forces',
          'Ansar Allah (Houthis)',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Yemen Internal Frontline & Displacement Report',
            source: 'UN OCHA',
            url: 'https://reliefweb.int/country/yem',
            published_at: '2026-10-23T06:30:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'SRB',
    country_name: 'Serbia',
    update_date: '2026-10-23',
    overall_threat_level: 2,
    dominant_type: 'protest',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Serbia (SRB)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 2 (Environmental & Civic Protest Wave)

### 1. Executive Situational Overview
Environmental movements, farmers' associations, and civic opposition groups held renewed rallies and highway blockades in Belgrade and Loznica (Jadar Valley) opposing lithium mining concessions and demanding stronger environmental and judicial oversight.

### 2. Active Conflict & Turmoil Areas Summary
- **Belgrade & Jadar Valley Environmental Protest:** Peaceful mass rallies in central Belgrade and road blockades near Loznica.`,
    citations: [
      {
        title:
          'Serbia Environmental Protests Over Jadar Lithium Project Continue',
        source: 'Balkan Insight',
        url: 'https://balkaninsight.com/serbia/',
        published_at: '2026-10-23T07:45:00Z',
      },
    ],
    areas: [
      {
        id: 'srb-belgrade-lithium-protest',
        title: 'Belgrade & Jadar Valley Anti-Mining Environmental Rallies',
        region_name: 'Belgrade / Mačva District',
        lat: 44.812,
        lon: 20.461,
        conflict_type: 'protest',
        scale_level: 2,
        scale_label: 'Tier 2 · Civic & Environmental Demonstrations',
        estimated_impact:
          '15,000+ marchers; 3-hour rail/highway symbolic blockades',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 35,
        coverage_area_km2: 3848,
        start_date: '2026-10-12',
        duration_days: 12,
        duration_category: 'acute',
        description:
          'Coordinated environmental and civic demonstrations in Belgrade and Loznica opposing Jadar Valley lithium extraction.',
        key_actors: [
          'Ne Damo Jadar Coalition',
          'Civic & Student Groups',
          'Ministry of Interior',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Serbia Environmental Protests Over Jadar Lithium Project',
            source: 'Balkan Insight',
            url: 'https://balkaninsight.com/serbia/',
            published_at: '2026-10-23T07:45:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'PAK',
    country_name: 'Pakistan',
    update_date: '2026-10-23',
    overall_threat_level: 4,
    dominant_type: 'insurgency',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Pakistan (PAK)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 4 (Border Province Counter-Insurgency & Political Protests)

### 1. Executive Situational Overview
Intelligence-based counter-insurgency operations (IBOs) by Pakistani security forces continue across Khyber Pakhtunkhwa (North & South Waziristan) and Balochistan following attacks by Tehreek-e-Taliban Pakistan (TTP) and Baloch separatist groups. Simultaneously, political rallies and Section 144 assembly restrictions were reported around Islamabad and Rawalpindi.

### 2. Active Conflict & Turmoil Areas Summary
- **Khyber Pakhtunkhwa (Waziristan–Bannu Belt):** Counter-insurgency sweeps and militant ambushes near the Afghan border.
- **Islamabad–Rawalpindi Red Zone Political Protest:** Opposition demonstrations over constitutional amendments and judicial reforms.`,
    citations: [
      {
        title: 'Pakistan Security & Political Updates — Dawn News',
        source: 'Dawn',
        url: 'https://www.dawn.com/pakistan',
        published_at: '2026-10-23T06:15:00Z',
      },
    ],
    areas: [
      {
        id: 'pak-kpk-waziristan',
        title:
          'Khyber Pakhtunkhwa (Waziristan–Bannu) Counter-Insurgency Corridor',
        region_name: 'Khyber Pakhtunkhwa',
        lat: 32.986,
        lon: 70.604,
        conflict_type: 'insurgency',
        scale_level: 4,
        scale_label: 'Tier 4 · Active Counter-Insurgency & Militant Clashes',
        estimated_impact:
          'Daily intelligence-based operations & checkpoint clashes',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 95,
        coverage_area_km2: 28352,
        start_date: '2022-11-28',
        duration_days: 1425,
        duration_category: 'entrenched',
        description:
          'Security force counter-terrorism sweeps against TTP militant cells across North/South Waziristan, Bannu, and Dera Ismail Khan.',
        key_actors: [
          'Pakistan Armed Forces / Frontier Corps',
          'Tehreek-e-Taliban Pakistan (TTP)',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Security Forces Conduct Operations in KP Districts',
            source: 'Dawn',
            url: 'https://www.dawn.com/pakistan',
            published_at: '2026-10-23T06:15:00Z',
          },
        ],
      },
      {
        id: 'pak-islamabad-protest',
        title: 'Islamabad–Rawalpindi Constitutional & Political Demonstrations',
        region_name: 'Islamabad Capital Territory',
        lat: 33.684,
        lon: 73.047,
        conflict_type: 'protest',
        scale_level: 3,
        scale_label:
          'Tier 3 · Metropolitan Political Rally & Container Cordons',
        estimated_impact:
          'Shipping container roadblocks on GT Road & metro bus suspension',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 25,
        coverage_area_km2: 1963,
        start_date: '2026-10-18',
        duration_days: 6,
        duration_category: 'flash',
        description:
          'Opposition political marches and lawyer association rallies in Islamabad and Rawalpindi met by Section 144 cordons.',
        key_actors: [
          'Opposition Political Coalition',
          'Bar Associations',
          'Islamabad Capital Police',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.93,
        citations: [
          {
            title:
              'Islamabad Traffic Plan & Security Cordons Amid Political Rally Calls',
            source: 'Dawn',
            url: 'https://www.dawn.com/pakistan',
            published_at: '2026-10-23T06:15:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'COL',
    country_name: 'Colombia',
    update_date: '2026-10-23',
    overall_threat_level: 3,
    dominant_type: 'insurgency',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Colombia (COL)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 3 (Regional Armed Group Clashes in Cauca & Catatumbo)

### 1. Executive Situational Overview
Clashes between Colombian military forces and Estado Mayor Central (EMC) dissident factions persist in Southwestern Colombia (Cauca Department, Micay Canyon) alongside ELN–dissident territorial disputes in Catatumbo (Norte de Santander).

### 2. Active Conflict & Turmoil Areas Summary
- **Cauca & Micay Canyon Counter-Insurgency Zone:** Colombian Army Operation Perseo clashes with Carlos Patiño front dissidents.`,
    citations: [
      {
        title:
          'Colombia Humanitarian & Armed Group Monitoring — Cauca & Catatumbo',
        source: 'UN OCHA Colombia',
        url: 'https://reliefweb.int/country/col',
        published_at: '2026-10-23T05:40:00Z',
      },
    ],
    areas: [
      {
        id: 'col-cauca-micay',
        title: 'Cauca & Micay Canyon Armed Group Counter-Offensive',
        region_name: 'Cauca Department',
        lat: 2.445,
        lon: -76.614,
        conflict_type: 'insurgency',
        scale_level: 3,
        scale_label: 'Tier 3 · Regional Counter-Insurgency & Drone Skirmishes',
        estimated_impact:
          'Rural confinement & displacement in El Plateado / Argelia',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 70,
        coverage_area_km2: 15393,
        start_date: '2024-10-12',
        duration_days: 742,
        duration_category: 'entrenched',
        description:
          'Colombian Armed Forces armored and air-mobile operations contesting EMC dissident strongholds in the Micay Canyon corridor.',
        key_actors: [
          'Colombian National Army',
          'EMC FARC Dissidents (Carlos Patiño Front)',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Colombia Cauca Humanitarian Snapshot',
            source: 'UN OCHA ReliefWeb',
            url: 'https://reliefweb.int/country/col',
            published_at: '2026-10-23T05:40:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'USA',
    country_name: 'United States',
    update_date: '2026-10-23',
    overall_threat_level: 2,
    dominant_type: 'protest',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: United States (USA)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 2 (Metropolitan Civic Protests, Labor Strikes & Border Enforcement Deployments)

### 1. Executive Situational Overview
Across the United States, daily turmoil consists primarily of peaceful-to-contentious urban civic demonstrations, organized labor picket lines, university campus rallies, and localized law-enforcement crowd-control deployments rather than armed conflict. Active protest clusters and labor actions are concentrated in major metropolitan corridors including New York City, Washington D.C., Los Angeles / Southern California, and the Pacific Northwest (Seattle–Portland), alongside state/federal security deployments along the Texas–Mexico Rio Grande sector.

### 2. Active Conflict & Turmoil Areas Summary
- **New York City Metro & University Corridor (Manhattan / Brooklyn):** Recurring civic coalitions, foreign-policy marches, and campus demonstrations along Midtown Manhattan, Foley Square, and university precincts with NYPD Strategic Response Group (SRG) cordons.
- **Washington D.C. Capitol & Federal Mall Precinct:** Permitted and spontaneous national advocacy marches, federal policy protests, and civil disobedience sit-ins around Capitol Hill and Lafayette Square.
- **Greater Los Angeles & San Pedro Bay Port Corridor:** Service-sector, healthcare, and port logistics labor picket lines alongside downtown civic rallies near LAPD Central Division.
- **Seattle–Portland Pacific Northwest Labor & Civic Corridor:** Industrial union strikes and urban activist marches in Seattle and downtown Portland.

### 3. Civil Society, Humanitarian & Infrastructure Impact
Impacts in US metropolitan zones are localized to temporary street closures, transit rerouting, municipal policing overtime, and sector-specific strike slowdowns in aerospace/manufacturing and healthcare. Constitutional governance and critical infrastructure operate normally.

### 4. Veracity & Multi-Agent Audit Notes
The Country Collector initially flagged the Manhattan civic demonstrations at Scale Tier 3; the Veracity Auditor challenged the rating, and the **3-Agent Review Board** (\`case-usa-nyc-01\`) calibrated the event to **Tier 2 (Localized Urban Protest)** based on ACLED US Crisis Monitor and AP News verification.`,
    citations: [
      {
        title:
          'ACLED US Crisis Monitor — Demonstrations & Political Violence Baseline',
        source: 'ACLED US Crisis Monitor',
        url: 'https://acleddata.com/united-states/',
        published_at: '2026-10-23T11:00:00Z',
      },
      {
        title: 'US Labor Strikes, Campus Protests & Civic Demonstrations Wire',
        source: 'Associated Press (AP News)',
        url: 'https://apnews.com/hub/protests-and-demonstrations',
        published_at: '2026-10-23T10:30:00Z',
      },
      {
        title: 'Cornell ILR Labor Action Tracker — Active US Strikes & Pickets',
        source: 'Cornell University ILR School',
        url: 'https://striketracker.ilr.cornell.edu/',
        published_at: '2026-10-23T09:15:00Z',
      },
    ],
    areas: [
      {
        id: 'usa-nyc-manhattan-protest',
        title: 'New York City Midtown & Campus Civic Demonstrations',
        region_name: 'New York Metropolitan Area (NY)',
        lat: 40.758,
        lon: -73.985,
        conflict_type: 'protest',
        scale_level: 2,
        scale_label: 'Tier 2 · Recurring Metropolitan Marches & NYPD Cordons',
        estimated_impact:
          '2,000–8,000 marchers; localized avenue closures & precinct arrests',
        geographic_coverage_type: 'point_city',
        coverage_radius_km: 18,
        coverage_area_km2: 1017,
        start_date: '2026-10-15',
        duration_days: 9,
        duration_category: 'acute',
        description:
          'Coalition street marches, housing/labor rallies, and university campus demonstrations across Manhattan and Brooklyn monitored by NYPD Strategic Response units.',
        key_actors: [
          'Civic Protest Coalitions',
          'Student & Labor Unions',
          'NYPD',
        ],
        verification_status: 'BOARD_MODIFIED',
        veracity_score: 0.96,
        review_case_id: 'case-usa-nyc-01',
        citations: [
          {
            title: 'US Protests & Demonstrations Live Coverage',
            source: 'AP News',
            url: 'https://apnews.com/hub/protests-and-demonstrations',
            published_at: '2026-10-23T10:30:00Z',
          },
          {
            title: 'ACLED United States Demonstration Tracker',
            source: 'ACLED',
            url: 'https://acleddata.com/united-states/',
            published_at: '2026-10-23T11:00:00Z',
          },
        ],
      },
      {
        id: 'usa-dc-capitol-rally',
        title: 'Washington D.C. National Mall & Capitol Hill Demonstrations',
        region_name: 'District of Columbia (DC)',
        lat: 38.889,
        lon: -77.009,
        conflict_type: 'protest',
        scale_level: 2,
        scale_label:
          'Tier 2 · Federal Policy Rallies & Civil Disobedience Sit-Ins',
        estimated_impact:
          '3,500+ demonstrators; Capitol Police & Park Police perimeter management',
        geographic_coverage_type: 'point_city',
        coverage_radius_km: 15,
        coverage_area_km2: 706,
        start_date: '2026-10-19',
        duration_days: 5,
        duration_category: 'flash',
        description:
          'National advocacy rallies, foreign-policy demonstrations, and congressional office sit-ins along Pennsylvania Avenue and the National Mall.',
        key_actors: [
          'National Advocacy Coalitions',
          'US Capitol Police',
          'US Park Police',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.97,
        citations: [
          {
            title: 'Washington D.C. Demonstrations & Federal Perimeter Updates',
            source: 'Reuters US',
            url: 'https://www.reuters.com/world/us/',
            published_at: '2026-10-23T10:00:00Z',
          },
        ],
      },
      {
        id: 'usa-la-labor-protest',
        title: 'Los Angeles Metro Labor Strikes & Civic Rallies',
        region_name: 'Los Angeles County (CA)',
        lat: 34.052,
        lon: -118.243,
        conflict_type: 'protest',
        scale_level: 2,
        scale_label:
          'Tier 2 · Multi-Site Labor Pickets & Downtown Civic Rallies',
        estimated_impact:
          'Hospitality, healthcare & port logistics picket lines across LA basin',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 24,
        coverage_area_km2: 1809,
        start_date: '2026-10-01',
        duration_days: 23,
        duration_category: 'acute',
        description:
          'Coordinated service-sector, university, and logistics worker picket lines paired with downtown civic demonstrations near Los Angeles City Hall.',
        key_actors: [
          'SEIU / Local Labor Unions',
          'Civic Activist Groups',
          'LAPD',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.95,
        citations: [
          {
            title: 'Cornell ILR Labor Action Tracker — California Strikes',
            source: 'Cornell ILR',
            url: 'https://striketracker.ilr.cornell.edu/',
            published_at: '2026-10-23T09:15:00Z',
          },
        ],
      },
      {
        id: 'usa-pnw-seattle-portland',
        title: 'Pacific Northwest Industrial Strike & Urban Protest Corridor',
        region_name: 'Puget Sound / Portland Metro (WA/OR)',
        lat: 47.606,
        lon: -122.332,
        conflict_type: 'protest',
        scale_level: 2,
        scale_label:
          'Tier 2 · Industrial Union Picket Lines & Urban Demonstrations',
        estimated_impact:
          'Manufacturing & healthcare union pickets; intermittent downtown marches',
        geographic_coverage_type: 'metro_zone',
        coverage_radius_km: 22,
        coverage_area_km2: 1520,
        start_date: '2026-09-15',
        duration_days: 39,
        duration_category: 'protracted',
        description:
          'Sustained industrial and healthcare labor picket lines in the Puget Sound corridor alongside recurring activist demonstrations in Seattle and Portland.',
        key_actors: [
          'Industrial & Healthcare Labor Unions',
          'Pacific Northwest Activist Coalitions',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.94,
        citations: [
          {
            title: 'US Labor & Demonstration Activity Monitor',
            source: 'AP News',
            url: 'https://apnews.com/hub/labor-unions',
            published_at: '2026-10-23T09:45:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'MEX',
    country_name: 'Mexico',
    update_date: '2026-10-23',
    overall_threat_level: 4,
    dominant_type: 'insurgency',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Mexico (MEX)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 4 (Cartel Intra-Faction Armed Clashes & Judicial Reform Protests)

### 1. Executive Situational Overview
Armed clashes and highway blockades (*narcobloqueos*) between rival Sinaloa Cartel factions (Los Chapitos vs. La Mayiza) continue across Culiacán and central Sinaloa despite heavy Mexican Army (SEDENA) and National Guard deployments. Simultaneously, judicial workers and legal associations maintain civic protests in Mexico City over constitutional judicial reforms.

### 2. Active Conflict & Turmoil Areas Summary
- **Culiacán & Central Sinaloa Armed Cartel Conflict:** Armed convoy clashes, highway blockades on Federal Highway 15, and SEDENA air/ground patrols.
- **Mexico City Reforma & Judicial Precinct Protests:** Demonstrations by judicial branch workers and law students in central Mexico City.`,
    citations: [
      {
        title: 'Mexico Security & Sinaloa Deployment Updates',
        source: 'Reuters Americas',
        url: 'https://www.reuters.com/world/americas/',
        published_at: '2026-10-23T10:15:00Z',
      },
    ],
    areas: [
      {
        id: 'mex-sinaloa-culiacan',
        title: 'Culiacán & Central Sinaloa Cartel Intra-Faction Clashes',
        region_name: 'Sinaloa State',
        lat: 24.809,
        lon: -107.394,
        conflict_type: 'insurgency',
        scale_level: 4,
        scale_label:
          'Tier 4 · Armed Cartel Clashes, Highway Blockades & SEDENA Deployment',
        estimated_impact:
          '2,500+ federal troops deployed; intermittent Highway 15 closures',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 58,
        coverage_area_km2: 10568,
        start_date: '2024-09-09',
        duration_days: 774,
        duration_category: 'entrenched',
        description:
          'Sustained armed confrontations between rival cartel factions in Culiacán and surrounding rural municipalities countered by Mexican Army and National Guard task forces.',
        key_actors: [
          'Mexican Army (SEDENA) & National Guard',
          'Sinaloa Armed Factions',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.96,
        citations: [
          {
            title: 'Mexican Forces Reinforce Sinaloa Amid Factional Clashes',
            source: 'Reuters Americas',
            url: 'https://www.reuters.com/world/americas/',
            published_at: '2026-10-23T10:15:00Z',
          },
        ],
      },
      {
        id: 'mex-cdmx-judicial-protest',
        title: 'Mexico City Paseo de la Reforma Judicial & Civic Rallies',
        region_name: 'Mexico City (CDMX)',
        lat: 19.432,
        lon: -99.133,
        conflict_type: 'protest',
        scale_level: 2,
        scale_label: 'Tier 2 · Civic & Judicial Worker Demonstrations',
        estimated_impact:
          'Localized Reforma avenue marches & court complex pickets',
        geographic_coverage_type: 'point_city',
        coverage_radius_km: 16,
        coverage_area_km2: 804,
        start_date: '2026-09-01',
        duration_days: 52,
        duration_category: 'protracted',
        description:
          'Civic assemblies and marches by judicial employees, bar associations, and university students along Paseo de la Reforma.',
        key_actors: ['Judicial Branch Workers Union', 'Civic Coalitions'],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.94,
        citations: [
          {
            title: 'Mexico City Judicial Reform Demonstrations',
            source: 'AP News',
            url: 'https://apnews.com/hub/mexico',
            published_at: '2026-10-23T09:50:00Z',
          },
        ],
      },
    ],
  },
  {
    country_iso: 'LBN',
    country_name: 'Lebanon',
    update_date: '2026-10-23',
    overall_threat_level: 5,
    dominant_type: 'armed_conflict',
    one_page_summary: `# Daily Conflict & Turmoil Dossier: Lebanon (LBN)
**Update Date:** 2026-10-23 | **Verification:** Country Collector + Veracity Auditor | **Overall Threat Level:** Tier 5 (Southern Litani Cross-Border Conflict & Humanitarian Displacement)

### 1. Executive Situational Overview
Intense cross-border artillery, airstrikes, and ground skirmishes persist across Southern Lebanon (Tyre, Nabatieh, Bint Jbeil, and Marjayoun districts) alongside targeted strikes in the Bekaa Valley and southern Beirut suburbs, driving over 1.2 million displaced residents into shelters across Mount Lebanon and northern governorates.`,
    citations: [
      {
        title: 'Lebanon Humanitarian Flash Update — UN OCHA',
        source: 'UN OCHA ReliefWeb',
        url: 'https://reliefweb.int/country/lbn',
        published_at: '2026-10-23T08:00:00Z',
      },
    ],
    areas: [
      {
        id: 'lbn-south-litani',
        title: 'South Lebanon Litani–Nabatieh–Tyre Conflict Zone',
        region_name: 'South & Nabatieh Governorates',
        lat: 33.27,
        lon: 35.35,
        conflict_type: 'armed_conflict',
        scale_level: 5,
        scale_label:
          'Tier 5 · High-Intensity Airstrikes, Artillery & Ground Clashes',
        estimated_impact:
          '1.2M+ displaced nationwide; widespread border municipality damage',
        geographic_coverage_type: 'provincial_corridor',
        coverage_radius_km: 48,
        coverage_area_km2: 7238,
        start_date: '2023-10-08',
        duration_days: 1111,
        duration_category: 'entrenched',
        description:
          'Active artillery, airstrike, and ground engagements across southern Lebanese border districts south of the Litani River.',
        key_actors: [
          'Hezbollah',
          'Israel Defense Forces (IDF)',
          'UNIFIL / Lebanese Armed Forces',
        ],
        verification_status: 'VERIFIED_DIRECT',
        veracity_score: 0.98,
        citations: [
          {
            title: 'UN OCHA Lebanon Situation Report',
            source: 'UN OCHA',
            url: 'https://reliefweb.int/country/lbn',
            published_at: '2026-10-23T08:00:00Z',
          },
        ],
      },
    ],
  },
];

export const SEED_REVIEW_BOARD_CASES = [
  {
    id: 'case-fra-paris-01',
    country_iso: 'FRA',
    country_name: 'France',
    conflict_area_id: 'fra-paris-protest',
    conflict_title:
      'Paris Inter-Union Fiscal & Public Sector Mass Demonstration',
    update_date: '2026-10-23',
    dispute_reason:
      'Disagreement on Scale Level (Tier 4 vs Tier 3) and crowd size attribution between union organizer figures (180,000) and Paris Police Prefecture figures (42,000).',
    collector_position:
      'Proposed Scale 4 (High-Intensity / National Crisis) citing CGT union press release reporting 180,000 demonstrators in Paris and 35% regional rail strike disruption.',
    verifier_thinking:
      'Let me cross-check the cited France 24 and Le Monde URLs. Both articles explicitly report two divergent crowd estimates: 180,000 from CGT organizers and 42,000 from the Paris Police Prefecture. Furthermore, hospital emergency services and main national airports remained operational, and clashes were confined to 18 arrests near Place de la Nation. Under our conflict rubric, Tier 4 requires systemic national paralysis or severe mass violence, whereas a scheduled inter-union strike march with localized skirmishes fits Tier 3 (Major Metropolitan Protest). I must challenge the Tier 4 rating.',
    verifier_objection:
      'Objection to Tier 4 scale rating. Independent dual-source reporting (Le Monde, France 24) shows a 42,000 Prefecture count vs 180,000 union count, and urban disruption remained localized to eastern Paris boulevards and partial rail schedules. Recommend Tier 3 with explicit dual-source range in metadata.',
    board_deliberation: [
      {
        seat: 1,
        agentName: 'Board Seat 1 — Source & Citation Auditor',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T09:32:11Z',
        message:
          'I have audited both cited URLs (France 24 and Le Monde). In French labor reporting, CGT and Interior Ministry figures routinely diverge by 3x–4x. Journalistic best practice requires citing both figures ("42,000 Prefecture to 180,000 CGT") rather than adopting the upper bound as sole ground truth. I vote to MODIFY the item to include both figures and adjust Scale to Tier 3.',
      },
      {
        seat: 2,
        agentName: 'Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T09:32:28Z',
        message:
          'Quantitative schema check: `conflict_type = protest` is accurate, `coverage_radius_km = 22` (Île-de-France inner ring) is accurate, and `duration_days = 5` (`flash`) is accurate. However, Scale Tier 4 requires multi-day urban paralysis or widespread infrastructure destruction. With 18 arrests and scheduled transit reductions, this strictly maps to `scale_level = 3`. I vote MODIFY_ITEM.',
      },
      {
        seat: 3,
        agentName: 'Board Seat 3 — Chief Adjudicator & Board Chair',
        thinking:
          'Both Seat 1 and Seat 2 concur with the Veracity Auditor objection. The Country Collector correctly identified the protest location, actors, and citations, but over-indexed on the single-source organizer turnout number. Modifying scale_level from 4 to 3 and preserving both turnout figures resolves the dispute with high journalistic integrity.',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T09:32:49Z',
        message:
          'Unanimous 3–0 Board Determination: Uphold the Veracity Auditor’s calibration. The item is approved with modification: `scale_level` is set to Tier 3, and `estimated_impact` is updated to explicitly cite both the 42,000 Prefecture and 180,000 CGT turnout figures.',
      },
    ],
    final_vote_tally: '3–0 MODIFY_ITEM',
    final_determination: 'BOARD_MODIFIED',
    resolution_summary:
      'Calibrated scale_level from Tier 4 to Tier 3 and recorded both Police Prefecture (42,000) and CGT union (180,000) crowd estimates for journalistic transparency.',
    applied_changes: {
      scale_level: { from: 4, to: 3 },
      estimated_impact: {
        from: '180,000 marchers in Paris',
        to: '42,000 (Prefecture) to 180,000 (CGT) marchers; 18 arrests near Nation',
      },
    },
  },
  {
    id: 'case-sdn-jazirah-01',
    country_iso: 'SDN',
    country_name: 'Sudan',
    conflict_area_id: 'sdn-jazirah-sennar',
    conflict_title: 'Al Jazirah & Sennar Agricultural Corridor Clashes',
    update_date: '2026-10-23',
    dispute_reason:
      'Disagreement on Geographic Coverage Radius (`45 km` metro_zone vs `130 km` provincial_corridor) following multi-village displacement across East Al Jazirah and Sennar.',
    collector_position:
      'Proposed a 45 km `metro_zone` centered solely on Wad Madani (`14.401, 33.519`) to avoid overlapping with the Khartoum tri-city circle.',
    verifier_thinking:
      'Checking the IOM DTM Sudan Flash Update URL: displacement and armed raids are documented across Rufaa, Tamboul, and eastern Al Jazirah villages extending south toward Sennar—well beyond a 45 km municipal circle around Wad Madani. Under-reporting the geographic coverage would mislead humanitarian and OSINT users about the true spatial footprint of the raids.',
    verifier_objection:
      'Objection to 45 km `metro_zone` footprint. IOM DTM citations confirm active raids across more than 30 eastern Al Jazirah villages and the Sennar border corridor. Coverage should be expanded to `provincial_corridor` (130 km radius).',
    board_deliberation: [
      {
        seat: 1,
        agentName: 'Board Seat 1 — Source & Citation Auditor',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T08:14:05Z',
        message:
          'IOM Displacement Tracking Matrix (DTM) and UN OCHA Sudan reports explicitly list eastern Al Jazirah towns (Rufaa, Tamboul) and northern Sennar in the same operational wave. A municipal 45 km radius omits half the cited localities. Vote: MODIFY_ITEM.',
      },
      {
        seat: 2,
        agentName: 'Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T08:14:22Z',
        message:
          'Geodesic calculation from Wad Madani (`14.401, 33.519`) to Sennar (`13.569, 33.567`) and Tamboul (`14.931, 33.385`) spans a 115–130 km axis. Setting `geographic_coverage_type = provincial_corridor` and `coverage_radius_km = 130` accurately bounds all verified incident coordinates without overlapping North Darfur.',
      },
      {
        seat: 3,
        agentName: 'Board Seat 3 — Chief Adjudicator & Board Chair',
        thinking:
          'Geospatial evidence from Seat 2 and citation audit from Seat 1 are conclusive. Expanding the radius from 45 km to 130 km (`provincial_corridor`) ensures the 3D globe overlay reflects the rural corridor affected by the clashes.',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T08:14:44Z',
        message:
          '3–0 Board Determination: Upgrade geographic coverage from `metro_zone` (45 km) to `provincial_corridor` (130 km, 53,092 km²) to encompass the full East Al Jazirah–Sennar displacement corridor.',
      },
    ],
    final_vote_tally: '3–0 MODIFY_ITEM',
    final_determination: 'BOARD_MODIFIED',
    resolution_summary:
      'Expanded geographic coverage from 45 km metro_zone to 130 km provincial_corridor based on IOM DTM multi-village displacement coordinates.',
    applied_changes: {
      geographic_coverage_type: {
        from: 'metro_zone',
        to: 'provincial_corridor',
      },
      coverage_radius_km: { from: 45, to: 130 },
    },
  },
  {
    id: 'case-phl-wps-01',
    country_iso: 'PHL',
    country_name: 'Philippines',
    conflict_area_id: 'phl-wps-scarborough',
    conflict_title:
      'West Philippine Sea (Scarborough & Sabina Shoal Maritime Zone)',
    update_date: '2026-10-23',
    dispute_reason:
      'Conflict Type classification dispute: `armed_conflict` vs `border_tension` for Coast Guard water-cannon and blocking maneuvers at Scarborough Shoal.',
    collector_position:
      'Classified the incident as `armed_conflict` because naval warships were observed over the horizon and vessel hull damage was reported from high-pressure water cannons.',
    verifier_thinking:
      'Reviewing the Reuters Asia and PCG reports: while high-pressure water cannons damaged a radar mast and navigation bracket, neither side discharged kinetic ordnance, missiles, or naval gunfire. Our schema defines `border_tension` specifically for militarized border standoffs, naval/coast-guard confrontations, and grey-zone maritime coercion. Labeling this `armed_conflict` conflates grey-zone maritime coercion with active war.',
    verifier_objection:
      'Objection to `armed_conflict` classification. Incident involves grey-zone maritime coercion (water cannons, blocking maneuvers) without kinetic weapon fire. Must be classified as `border_tension` so globe users can distinguish maritime standoffs from shooting wars.',
    board_deliberation: [
      {
        seat: 1,
        agentName: 'Board Seat 1 — Source & Citation Auditor',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T06:05:10Z',
        message:
          'Official Philippine Coast Guard (PCG) statements and Reuters coverage explicitly describe "dangerous blocking maneuvers and water cannoning" by Coast Guard vessels, with zero shots fired. Vote: MODIFY_ITEM to `border_tension`.',
      },
      {
        seat: 2,
        agentName: 'Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T06:05:29Z',
        message:
          'Taxonomy rule check: `border_tension` covers "Militarized border standoffs, naval/coast-guard confrontations, airspace incursions, and hybrid blockades." Reclassifying to `border_tension` renders the zone in Tactical Gold (`#ffe600`) on the globe rather than Crimson Red (`#ff2e4c`), preserving visual clarity.',
      },
      {
        seat: 3,
        agentName: 'Board Seat 3 — Chief Adjudicator & Board Chair',
        thinking:
          'Clear consensus across all three board members. Visual distinction on the God’s Eye globe depends on strict adherence to the taxonomy definitions.',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T06:05:50Z',
        message:
          '3–0 Board Determination: Reclassify `conflict_type` from `armed_conflict` to `border_tension` (Scale Tier 3, 160 km EEZ maritime radius).',
      },
    ],
    final_vote_tally: '3–0 MODIFY_ITEM',
    final_determination: 'BOARD_MODIFIED',
    resolution_summary:
      'Reclassified West Philippine Sea incident from armed_conflict to border_tension to accurately reflect grey-zone coast guard confrontation.',
    applied_changes: {
      conflict_type: { from: 'armed_conflict', to: 'border_tension' },
    },
  },
  {
    id: 'case-ken-nairobi-01',
    country_iso: 'KEN',
    country_name: 'Kenya',
    conflict_area_id: 'ken-nairobi-cbd-protest',
    conflict_title:
      'Nairobi CBD Civic Accountability & Healthcare Funding Protest',
    update_date: '2026-10-23',
    dispute_reason:
      'Dispute over whether decentralized youth & healthcare union marches in Nairobi constitute a Tier 4 `political_crisis` or a Tier 3 `protest`.',
    collector_position:
      'Proposed `political_crisis` at Scale 4 due to heavy police deployment around Parliament Road and calls by organizers for cabinet resignations.',
    verifier_thinking:
      'Let us distinguish between June 2024 events and today’s (2026-10-23) demonstrations. Today’s reporting in AfricaNews and KNCHR confirms street demonstrations and union marches along Moi Avenue and Uhuru Highway, while constitutional institutions and Parliament operated normally. Therefore, `protest` at Scale 3 (`flash` duration) is the accurate classification.',
    verifier_objection:
      'Objection to `political_crisis` (Tier 4). Current events represent civic street demonstrations and union strikes (`protest`, Tier 3) rather than constitutional paralysis.',
    board_deliberation: [
      {
        seat: 1,
        agentName: 'Board Seat 1 — Source & Citation Auditor',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T08:50:12Z',
        message:
          'KNCHR and AfricaNews reports frame the event as civic anti-corruption and healthcare union demonstrations in Nairobi CBD. Vote: MODIFY_ITEM to `protest` (Scale 3).',
      },
      {
        seat: 2,
        agentName: 'Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T08:50:31Z',
        message:
          'Concur. Setting `conflict_type = protest`, `scale_level = 3`, `coverage_radius_km = 18` (`point_city`), and `duration_category = flash` (4 days) matches all empirical criteria.',
      },
      {
        seat: 3,
        agentName: 'Board Seat 3 — Chief Adjudicator & Board Chair',
        thinking: 'Unanimous agreement to classify as a Tier 3 urban protest.',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T08:50:48Z',
        message:
          '3–0 Board Determination: Classify Nairobi CBD mobilization as `protest` (Scale Tier 3, Flash duration <7d).',
      },
    ],
    final_vote_tally: '3–0 MODIFY_ITEM',
    final_determination: 'BOARD_MODIFIED',
    resolution_summary:
      'Classified Nairobi CBD events as Tier 3 Protest (`protest`) rather than Tier 4 Political Crisis.',
    applied_changes: {
      conflict_type: { from: 'political_crisis', to: 'protest' },
      scale_level: { from: 4, to: 3 },
    },
  },
  {
    id: 'case-mmr-sagaing-01',
    country_iso: 'MMR',
    country_name: 'Myanmar',
    conflict_area_id: 'mmr-sagaing-dryzone',
    conflict_title: 'Sagaing–Chindwin Basin Guerrilla & Airstrike Belt',
    update_date: '2026-10-23',
    dispute_reason:
      'Single-source uncorroborated social media claim of a fighter jet shootdown included in the Collector draft description.',
    collector_position:
      'Included a claim from a local Telegram channel that a fighter jet was shot down over Pale Township alongside verified ground clashes and airstrikes.',
    verifier_thinking:
      'Checking UN OCHA Myanmar and The Irrawaddy citations: both confirm intense ground clashes, riverine ambushes, and SAC airstrikes in Sagaing, but neither corroborates a fighter jet shootdown today. Single-source unverified social media claims must be stripped before publication.',
    verifier_objection:
      'Objection to uncorroborated aircraft shootdown claim in description. Ground clashes and SAC airstrikes in Sagaing are verified, but the shootdown claim lacks multi-source corroboration.',
    board_deliberation: [
      {
        seat: 1,
        agentName: 'Board Seat 1 — Source & Citation Auditor',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T07:12:04Z',
        message:
          'Neither The Irrawaddy nor UN OCHA corroborates an aircraft shootdown on 2026-10-23. We must remove the unverified claim while keeping the verified Sagaing insurgency and airstrike entry.',
      },
      {
        seat: 2,
        agentName: 'Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T07:12:19Z',
        message:
          'Even without the uncorroborated shootdown claim, Sagaing Region remains a Tier 4 `insurgency` / `multi_region` zone (135 km radius) with 1.2M+ IDPs. Vote: MODIFY_ITEM to sanitize description.',
      },
      {
        seat: 3,
        agentName: 'Board Seat 3 — Chief Adjudicator & Board Chair',
        thinking:
          'Removing unverified single-source claims while preserving verified conflict zones is the core mission of this review board.',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T07:12:38Z',
        message:
          '3–0 Board Determination: Retain the Sagaing–Chindwin Basin conflict area at Tier 4 with uncorroborated aircraft claim removed from the summary.',
      },
    ],
    final_vote_tally: '3–0 MODIFY_ITEM',
    final_determination: 'BOARD_MODIFIED',
    resolution_summary:
      'Sanitized uncorroborated single-source claim while approving the verified Sagaing Tier 4 insurgency zone.',
    applied_changes: {
      description: {
        from: 'Persistent asymmetric warfare and reported fighter jet shootdown in Pale Township.',
        to: 'Persistent asymmetric warfare between local People’s Defense Forces (PDF) and SAC armored riverine convoys and air units.',
      },
    },
  },
  {
    id: 'case-ven-caracas-01',
    country_iso: 'VEN',
    country_name: 'Venezuela',
    conflict_area_id: 'ven-caracas-crisis',
    conflict_title: 'Caracas Metropolitan Political Turmoil & Civic Assemblies',
    update_date: '2026-10-23',
    dispute_reason:
      'Dispute on whether Caracas should be categorized primarily as `political_crisis` (protracted/entrenched) or `protest` (flash).',
    collector_position:
      'Categorized Caracas as `political_crisis` (Tier 3, entrenched since July 2024 election dispute) encompassing both institutional deadlock and recurring civic assemblies.',
    verifier_thinking:
      'The Veracity Auditor questioned whether today’s university and pensioner assemblies should split into a separate `flash` protest or remain unified under the ongoing `political_crisis` entry.',
    verifier_objection:
      'Requested Review Board ruling on whether to reclassify as `protest` (`flash`) or uphold `political_crisis` (`entrenched`).',
    board_deliberation: [
      {
        seat: 1,
        agentName: 'Board Seat 1 — Source & Citation Auditor',
        vote: 'APPROVE_COLLECTOR',
        timestamp: '2026-10-23T07:40:10Z',
        message:
          'UN OHCHR and ReliefWeb sources explicitly frame today’s Caracas assemblies as part of the continuous post-July 2024 institutional and electoral crisis. Upholding `political_crisis` preserves historical continuity. Vote: APPROVE_COLLECTOR.',
      },
      {
        seat: 2,
        agentName: 'Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T07:40:28Z',
        message:
          'I slightly favor splitting street assemblies into `protest`, though keeping `political_crisis` at Tier 3 with 817d duration is also schema-valid.',
      },
      {
        seat: 3,
        agentName: 'Board Seat 3 — Chief Adjudicator & Board Chair',
        thinking:
          'Seat 1 votes APPROVE_COLLECTOR and Seat 2 notes both are schema-valid. Because the overarching driver in Caracas is constitutional/electoral deadlock accompanied by GNB security cordons, `political_crisis` (Electric Cyan on the globe) gives analysts the clearest distinction from purely economic labor strikes.',
        vote: 'APPROVE_COLLECTOR',
        timestamp: '2026-10-23T07:40:51Z',
        message:
          '2–1 Board Determination: APPROVE_COLLECTOR. Uphold the Country Collector’s classification of Caracas as `political_crisis` (Tier 3, Entrenched duration).',
      },
    ],
    final_vote_tally: '2–1 APPROVE_COLLECTOR',
    final_determination: 'BOARD_APPROVED',
    resolution_summary:
      'Upheld Country Collector classification (`political_crisis`, Tier 3) by 2–1 majority vote to reflect continuous institutional crisis.',
    applied_changes: {},
  },
  {
    id: 'case-usa-nyc-01',
    country_iso: 'USA',
    country_name: 'United States',
    conflict_area_id: 'usa-nyc-manhattan-protest',
    conflict_title: 'New York City Midtown & Campus Civic Demonstrations',
    update_date: '2026-10-23',
    dispute_reason:
      'Disagreement on Scale Level (Tier 3 Regional Turmoil vs Tier 2 Localized Urban Demonstration) for New York City civic and university rallies.',
    collector_position:
      'Proposed Scale Tier 3 due to multi-block NYPD Strategic Response Group (SRG) deployments, avenue closures in Midtown Manhattan, and simultaneous campus demonstrations.',
    verifier_thinking:
      'Auditing against ACLED US Crisis Monitor and AP News wire reports: while demonstrations drew 2,000–8,000 participants and temporary Midtown avenue closures, subway transit, financial markets, and municipal operations continued uninterrupted with peaceful dispersal across most precincts. Under our global rubric, Tier 3 is reserved for major city-paralyzing unrest (such as nationwide general strikes), whereas permitted/semi-permitted US metropolitan marches belong at Scale Tier 2.',
    verifier_objection:
      'Objection to Tier 3 rating. ACLED and AP News confirm peaceful-to-contentious urban marches with localized NYPD traffic cordons and no systemic citywide disruption. Recommend calibrating `scale_level` from 3 to 2.',
    board_deliberation: [
      {
        seat: 1,
        agentName: 'Board Seat 1 — Source & Citation Auditor',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T11:08:14Z',
        message:
          'AP News and ACLED US Crisis Monitor classify these New York events as routine metropolitan demonstrations and labor/campus rallies without mass violence or citywide shutdowns. Vote: MODIFY_ITEM to Scale Tier 2.',
      },
      {
        seat: 2,
        agentName: 'Board Seat 2 — Geospatial, Scale & Taxonomy Specialist',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T11:08:33Z',
        message:
          'Schema & scale calibration: keeping US metropolitan protests at `scale_level = 2` (`coverage_radius_km = 18`, `point_city`) ensures proper visual hierarchy on the globe relative to Tier 4/5 armed conflict zones in Ukraine, Sudan, and Haiti.',
      },
      {
        seat: 3,
        agentName: 'Board Seat 3 — Chief Adjudicator & Board Chair',
        thinking:
          'Unanimous agreement across all three seats. Calibrating US urban protests to Tier 2 ensures the US is accurately represented on the globe for civic unrest and labor strikes without exaggerating their severity relative to active war zones.',
        vote: 'MODIFY_ITEM',
        timestamp: '2026-10-23T11:08:52Z',
        message:
          '3–0 Board Determination: Approve the New York City protest zone with `scale_level` calibrated from Tier 3 to Tier 2.',
      },
    ],
    final_vote_tally: '3–0 MODIFY_ITEM',
    final_determination: 'BOARD_MODIFIED',
    resolution_summary:
      'Calibrated New York City civic/campus demonstrations from Tier 3 to Tier 2 to accurately reflect localized US urban protest activity.',
    applied_changes: {
      scale_level: { from: 3, to: 2 },
    },
  },
];
