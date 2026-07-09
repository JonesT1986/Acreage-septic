'use strict';

/**
 * province-content.js  (bilingual: en + fr)
 * -------------------------------------------------------------------------
 * Province-LEVEL soil + septic-permit content for AcreageSeptic town pages.
 * Every page is rendered in ITS OWN language (read from <html lang>), so a
 * /fr/ page gets French and a /en/ page gets English, regardless of province.
 *
 * Province-level on purpose (not per-town soil zones) so a statement is never
 * wrong for one town. Regulatory facts verified against the primary regulator
 * / legislation (June 2026). Official law and regulator names are kept in
 * their original language in BOTH renderings, because those are proper titles.
 *
 * The one value that genuinely varies and is NOT hard-coded is the permit FEE
 * in most provinces — phrased as "set by <authority>". Confirmed fixed values:
 * NB $150, NL nil (systems under 4,546 L/day).
 *
 * VERIFY before launch (same review you already planned): the SK regulator
 * wording and any province where you want a dollar figure on the fee.
 * -------------------------------------------------------------------------
 */

const PROVINCES = {
  SK: {
    code: 'SK', defaultLang: 'en', names: ['sk', 'sask', 'saskatchewan'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'Most of Saskatchewan sits on glacial till and clay-rich prairie soils. Heavy clay with slow percolation is common, broken up by sandy and loam pockets, and seasonal water tables can run high near sloughs, river valleys, and lake country. Soil and water-table conditions are what decide whether a site can take a conventional field or needs a mound, pressure-distribution, or holding-tank design.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'La majeure partie de la Saskatchewan repose sur des tills glaciaires et des sols de prairie riches en argile. L’argile lourde à percolation lente est courante, entrecoupée de poches de sable et de loam, et la nappe phréatique peut être élevée près des marécages, des vallées fluviales et des lacs. Les conditions du sol et de la nappe déterminent si un site convient à un champ conventionnel ou exige un système surélevé, à distribution sous pression ou à réservoir de rétention.' }
    },
    permit: {
      en: {
        authority: 'Public health inspectors with the Saskatchewan Health Authority (the Ministry of Health is responsible for the regulations; Regina, Saskatoon and Lloydminster administer their own areas). A separate plumbing permit from TSASK also applies to rural private systems.',
        law: 'The Private Sewage Works Regulations, under The Public Health Act, 1994. Note: effective November 1, 2026, designer certification becomes mandatory and the Shoreland Pollution Control Regulations are folded in — worth planning around for lakeshore and cabin-country projects.',
        fee: 'Set by your local public health office; budget for the separate TSASK plumbing permit as well.',
        apply: 'Site and soil information plus a system design, a permit issued before installation, and — for designs dated on or after November 1, 2026 — a certified designer.'
      },
      fr: {
        authority: 'Les inspecteurs en santé publique de la Saskatchewan Health Authority (le ministère de la Santé est responsable du règlement; Regina, Saskatoon et Lloydminster administrent leurs propres secteurs). Un permis de plomberie distinct de TSASK s’applique aussi aux systèmes privés ruraux.',
        law: 'The Private Sewage Works Regulations, en vertu de The Public Health Act, 1994. À noter : à compter du 1er novembre 2026, la certification du concepteur devient obligatoire et les Shoreland Pollution Control Regulations y sont intégrées — à prévoir pour les projets riverains et de chalet.',
        fee: 'Fixé par votre bureau de santé publique local; prévoyez aussi le permis de plomberie TSASK distinct.',
        apply: 'Renseignements sur le site et le sol, une conception de système, un permis délivré avant l’installation et — pour les conceptions datées du 1er novembre 2026 ou après — un concepteur certifié.'
      }
    }
  },

  AB: {
    code: 'AB', defaultLang: 'en', names: ['ab', 'alta', 'alberta'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'Alberta soils range from black chernozemic prairie loams to clay-heavy glacial till across the central plains, with sand and gravel deposits in between. Freeze-thaw and Chinook-driven ground movement are real design factors here, so tank anchoring and field placement matter as much as percolation rate.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'Les sols de l’Alberta vont des loams chernozémiques noirs de prairie aux tills glaciaires argileux des plaines centrales, avec des dépôts de sable et de gravier. Le gel-dégel et les mouvements de sol liés aux chinooks sont des facteurs de conception réels, de sorte que l’ancrage des réservoirs et l’emplacement du champ comptent autant que le taux de percolation.' }
    },
    permit: {
      en: {
        authority: 'Your accredited municipality or a permit agency such as ASCA, through a certified Safety Codes Officer (oversight sits with the Safety Codes Council and Municipal Affairs).',
        law: 'The Private Sewage Disposal Systems Regulation (AR 229/97) under the Safety Codes Act, which adopts the Alberta Private Sewage Systems Standard of Practice 2021.',
        fee: 'Set by the accredited municipality or permit agency that serves your area.',
        apply: 'A site evaluation and system design report (per the Standard of Practice), submitted by a certified installer or a qualifying owner, with the permit issued before any work begins.'
      },
      fr: {
        authority: 'Votre municipalité accréditée ou un organisme de permis comme l’ASCA, par l’entremise d’un agent des codes de sécurité (supervision : Safety Codes Council et Affaires municipales).',
        law: 'The Private Sewage Disposal Systems Regulation (AR 229/97), en vertu du Safety Codes Act, qui adopte l’Alberta Private Sewage Systems Standard of Practice 2021.',
        fee: 'Fixé par la municipalité accréditée ou l’organisme de permis de votre secteur.',
        apply: 'Une évaluation du site et un rapport de conception (selon le Standard of Practice), soumis par un installateur certifié ou un propriétaire admissible, le permis étant délivré avant les travaux.'
      }
    }
  },

  BC: {
    code: 'BC', defaultLang: 'en', names: ['bc', 'british-columbia'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'British Columbia is the most variable province for soils: thin layers over bedrock on the coast and Interior uplands, deep sand and gravel in valley bottoms, and clay in some lowlands. A site-specific soil assessment is central to choosing a system here.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'La Colombie-Britannique est la province aux sols les plus variables : couches minces sur le roc sur la côte et les hautes terres de l’intérieur, sable et gravier profonds dans les fonds de vallée, et argile dans certaines basses terres. Une évaluation du sol propre au site est essentielle.' }
    },
    permit: {
      en: {
        authority: 'An "Authorized Person" — a Registered Onsite Wastewater Practitioner (ASTTBC) or a professional engineer — who files the system record and a letter of certification with your regional Health Authority.',
        law: 'The Sewerage System Regulation (B.C. Reg. 326/2004) under the Public Health Act.',
        fee: 'A filing fee set by your regional health authority.',
        apply: 'An Authorized Person to plan and file the system; the filing is made before construction and the letter of certification within 30 days of completion.'
      },
      fr: {
        authority: 'Une « personne autorisée » — un praticien enregistré en traitement des eaux usées sur place (ASTTBC) ou un ingénieur — qui dépose le dossier du système et une lettre de certification auprès de votre régie régionale de la santé.',
        law: 'The Sewerage System Regulation (B.C. Reg. 326/2004), en vertu du Public Health Act.',
        fee: 'Des frais de dépôt fixés par votre régie régionale de la santé.',
        apply: 'Une personne autorisée pour planifier et déposer le dossier; le dépôt se fait avant la construction et la lettre de certification dans les 30 jours suivant l’achèvement.'
      }
    }
  },

  MB: {
    code: 'MB', defaultLang: 'en', names: ['mb', 'man', 'manitoba'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'Heavy lacustrine clays dominate the Red River Valley and much of southern Manitoba — slow-draining, with high water tables — while the Interlake and eastern regions run sandier. Several areas are designated sensitive, which restricts the systems that can be installed.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'Des argiles lacustres lourdes dominent la vallée de la rivière Rouge et une grande partie du sud du Manitoba — drainage lent et nappe élevée — tandis que l’Interlake et l’est sont plus sablonneux. Plusieurs secteurs sont désignés sensibles, ce qui restreint les systèmes permis.' }
    },
    permit: {
      en: {
        authority: 'Manitoba Environment and Climate Change, through the regional Environment Officer for your area.',
        law: 'The Onsite Wastewater Management Systems Regulation (M.R. 83/2003) under The Environment Act (for systems under 10,000 L/day).',
        fee: 'Set under The Environment Act Fees Regulation.',
        apply: 'A registration application with a complete site plan (and soil analysis if requested), work by a certified installer, and attention to sensitive-area restrictions.'
      },
      fr: {
        authority: 'Manitoba Environment and Climate Change, par l’entremise de l’agent régional de l’environnement de votre secteur.',
        law: 'The Onsite Wastewater Management Systems Regulation (M.R. 83/2003), en vertu de The Environment Act (systèmes de moins de 10 000 L/jour).',
        fee: 'Fixé selon The Environment Act Fees Regulation.',
        apply: 'Une demande d’enregistrement avec un plan de site complet (et une analyse de sol si demandée), des travaux par un installateur certifié, et le respect des restrictions des zones sensibles.'
      }
    }
  },

  ON: {
    code: 'ON', defaultLang: 'en', names: ['on', 'ont', 'ontario'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'Ontario spans clay plains and glacial tills in the south, sandy outwash in places, and thin soils over Canadian Shield bedrock through central and northern Ontario. Most rural homes use a Class 4 (septic tank plus leaching bed) system, with the bed type driven by the site.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'L’Ontario comprend des plaines argileuses et des tills glaciaires au sud, des dépôts sablonneux par endroits, et des sols minces sur le roc du Bouclier canadien au centre et au nord. La plupart des maisons rurales utilisent un système de classe 4 (fosse septique et champ d’épuration), le type de champ dépendant du site.' }
    },
    permit: {
      en: {
        authority: 'The "principal authority" for your area, which may be the municipality, a public health unit, or a conservation authority.',
        law: 'Part 8 (Sewage Systems) of the Ontario Building Code, under the Building Code Act (for systems under 10,000 L/day).',
        fee: 'Set by the principal authority that handles your area.',
        apply: 'A sewage system permit before construction, supported by soil / test-pit information and a design (bedroom count and flows), prepared by a qualified (BCIN) designer or installer unless you install your own.'
      },
      fr: {
        authority: 'L’« autorité principale » de votre secteur, soit la municipalité, un bureau de santé publique ou un office de protection de la nature.',
        law: 'La partie 8 (Sewage Systems) du Code du bâtiment de l’Ontario, en vertu du Building Code Act (systèmes de moins de 10 000 L/jour).',
        fee: 'Fixé par l’autorité principale de votre secteur.',
        apply: 'Un permis de système d’évacuation avant la construction, appuyé par des renseignements de sol / fosses d’essai et une conception (nombre de chambres et débits), préparés par un concepteur ou installateur qualifié (BCIN), sauf si vous l’installez vous-même.'
      }
    }
  },

  QC: {
    code: 'QC', defaultLang: 'fr', names: ['qc', 'que', 'quebec', 'québec'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'The St. Lawrence Lowlands sit on sensitive marine clays (Champlain / Leda clays), while elsewhere you find sandy and rocky Shield soils. Water tables can be high in low-lying areas. Soil, slope, and water-table level decide which system is permitted.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'Les basses-terres du Saint-Laurent reposent sur des argiles marines sensibles (argiles Champlain / Leda), tandis qu’ailleurs on trouve des sols sableux et rocheux du Bouclier. La nappe phréatique peut être haute dans les secteurs bas. Le sol, la pente et le niveau de la nappe déterminent le type d’installation permis.' }
    },
    permit: {
      en: {
        authority: 'Your municipality issues the permit; the design must be done by a competent professional (a technologist or engineer).',
        law: 'The Regulation respecting waste water disposal systems for isolated dwellings (Q-2, r. 22), under the Environment Quality Act. Amendments took effect March 1, 2026 (flood zones, water table).',
        fee: 'Set by your municipality.',
        apply: 'A municipal permit obtained before work begins, supported by a site characterization study prepared by a professional.'
      },
      fr: {
        authority: 'Votre municipalité délivre le permis; la conception doit être faite par un professionnel compétent (technologue ou ingénieur).',
        law: 'Le Règlement sur l’évacuation et le traitement des eaux usées des résidences isolées (Q-2, r. 22), en vertu de la Loi sur la qualité de l’environnement. Des modifications sont en vigueur depuis le 1er mars 2026 (zones inondables, nappe phréatique).',
        fee: 'Fixé par votre municipalité.',
        apply: 'Un permis municipal obtenu avant les travaux, appuyé par une étude de caractérisation du site réalisée par un professionnel.'
      }
    }
  },

  NB: {
    code: 'NB', defaultLang: 'en', names: ['nb', 'new-brunswick', 'nouveau-brunswick'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'New Brunswick soils are mostly glacial till, often shallow over bedrock, with silt and clay in the river valleys. Wetlands and high water tables are common siting constraints, and difficult sites may call for an engineered or raised design.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'Les sols du Nouveau-Brunswick sont surtout des tills glaciaires, souvent minces sur le roc, avec du limon et de l’argile dans les vallées fluviales. Les milieux humides et les nappes élevées sont des contraintes d’implantation courantes, et les sites difficiles peuvent exiger une conception techniquement étudiée ou surélevée.' }
    },
    permit: {
      en: {
        authority: 'The Department of Public Safety (Technical Inspection Services), with applications submitted by a licensed installer and paid at Service New Brunswick.',
        law: 'The On-site Sewage Disposal System Regulation (NB Reg 2009-137) under the Public Health Act.',
        fee: '$150 application fee, paid at Service New Brunswick.',
        apply: 'A licensed installer to submit the application with test-pit results, and a provincial inspection before the system is covered.'
      },
      fr: {
        authority: 'Le ministère de la Sécurité publique (Technical Inspection Services); les demandes sont soumises par un installateur licencié et payées à Service Nouveau-Brunswick.',
        law: 'The On-site Sewage Disposal System Regulation (NB Reg 2009-137), en vertu du Public Health Act.',
        fee: 'Frais de demande de 150 $, payés à Service Nouveau-Brunswick.',
        apply: 'Un installateur licencié pour soumettre la demande avec les résultats des fosses d’essai, et une inspection provinciale avant le recouvrement du système.'
      }
    }
  },

  NS: {
    code: 'NS', defaultLang: 'en', names: ['ns', 'nova-scotia', 'nouvelle-écosse', 'nouvelle-ecosse'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'Nova Scotia has thin, often acidic soils over slate and granite bedrock, with glacial tills and drumlins and a wet climate that keeps water tables elevated. Waterfront lots carry extra setback and siting rules.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'La Nouvelle-Écosse présente des sols minces, souvent acides, sur du schiste et du granite, avec des tills glaciaires et des drumlins, et un climat humide qui maintient les nappes élevées. Les terrains riverains comportent des règles de retrait et d’implantation supplémentaires.' }
    },
    permit: {
      en: {
        authority: 'Nova Scotia Environment and Climate Change (NSE).',
        law: 'The On-site Sewage Disposal Systems Regulations (N.S. Reg. 194/2007) under the Environment Act.',
        fee: 'Set under the provincial Fees Regulations.',
        apply: 'A Qualified Person to select or design the system and a certified installer; you submit a notification (or apply for approval if it falls outside the Standard), and a certificate of installation is filed after completion.'
      },
      fr: {
        authority: 'Nova Scotia Environment and Climate Change (NSE).',
        law: 'The On-site Sewage Disposal Systems Regulations (N.S. Reg. 194/2007), en vertu de l’Environment Act.',
        fee: 'Fixé selon le Fees Regulations provincial.',
        apply: 'Une personne qualifiée pour sélectionner ou concevoir le système et un installateur certifié; vous soumettez un avis (ou une demande d’approbation si hors norme), et un certificat d’installation est déposé après l’achèvement.'
      }
    }
  },

  PE: {
    code: 'PE', defaultLang: 'en', names: ['pe', 'pei', 'prince-edward-island', 'île-du-prince-édouard', 'ile-du-prince-edouard'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'Prince Edward Island is known for red sandy loam over sandstone — generally well-draining, but shallow to bedrock in places and underlain by nitrate-sensitive groundwater the whole island depends on, so system siting and setbacks are taken seriously.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'L’Île-du-Prince-Édouard est reconnue pour son loam sableux rouge sur grès — généralement bien drainé, mais parfois peu profond jusqu’au roc et reposant sur une nappe sensible aux nitrates dont dépend toute l’île; l’implantation et les retraits sont donc pris au sérieux.' }
    },
    permit: {
      en: {
        authority: 'The PEI Department of Environment, Energy and Climate Action.',
        law: 'The Sewage Disposal Systems Regulations under the Water Act.',
        fee: 'Set by the province; a licensed septic contractor is required.',
        apply: 'A licensed septic contractor, a design meeting provincial standards, and provincial approval with the required setbacks.'
      },
      fr: {
        authority: 'Le PEI Department of Environment, Energy and Climate Action.',
        law: 'The Sewage Disposal Systems Regulations, en vertu du Water Act.',
        fee: 'Fixé par la province; un entrepreneur en fosses septiques licencié est requis.',
        apply: 'Un entrepreneur licencié, une conception conforme aux normes provinciales et l’approbation provinciale avec les retraits requis.'
      }
    }
  },

  NL: {
    code: 'NL', defaultLang: 'en', names: ['nl', 'nfld', 'newfoundland', 'newfoundland-and-labrador', 'labrador', 'terre-neuve'],
    soil: {
      en: { title: 'Soil in this area',
        body: 'Newfoundland and Labrador soils are typically thin, acidic and rocky over bedrock, with extensive bogs and peatlands. Shallow, poorly draining ground is widespread, so a thorough site evaluation decides whether a lot can take a standard system at all.' },
      fr: { title: 'Le sol dans votre secteur',
        body: 'Les sols de Terre-Neuve-et-Labrador sont typiquement minces, acides et rocheux sur le roc, avec de vastes tourbières. Le sol peu profond et mal drainé est répandu; une évaluation rigoureuse du site détermine si un terrain peut recevoir un système standard.' }
    },
    permit: {
      en: {
        authority: 'Service NL (the Government Service Centre), with the design prepared by an Approved Designer registered with the province.',
        law: 'The Sanitation Regulations (CNLR 803/96) under the Health and Community Services Act (for systems under 4,546 L/day).',
        fee: 'No provincial fee for systems under 4,546 L/day.',
        apply: 'An Approved Designer to prepare the plot plan and design, submitted to Service NL for approval before any excavation.'
      },
      fr: {
        authority: 'Service NL (Government Service Centre); la conception est préparée par un concepteur approuvé enregistré auprès de la province.',
        law: 'The Sanitation Regulations (CNLR 803/96), en vertu du Health and Community Services Act (systèmes de moins de 4 546 L/jour).',
        fee: 'Aucuns frais provinciaux pour les systèmes de moins de 4 546 L/jour.',
        apply: 'Un concepteur approuvé pour préparer le plan et la conception, soumis à Service NL pour approbation avant toute excavation.'
      }
    }
  }
};

const LABELS = {
  en: {
    sectionHeading: 'Soil conditions and septic permits',
    permitTitle: 'Permit basics',
    authorityLabel: 'Who regulates it',
    lawLabel: 'Governing rules',
    feeLabel: 'Permit fee',
    applyLabel: 'What you need to apply',
    scopeNote: 'These permits cover installing, replacing, or altering a system — not routine pump-outs. Details are province-level; confirm current requirements with the authority above before starting work.',
    cantFindTown: "Can't find your town? Let us know."
  },
  fr: {
    sectionHeading: 'Conditions du sol et permis d’installation septique',
    permitTitle: 'L’essentiel du permis',
    authorityLabel: 'Qui réglemente',
    lawLabel: 'Cadre réglementaire',
    feeLabel: 'Frais de permis',
    applyLabel: 'Ce qu’il faut pour faire une demande',
    scopeNote: 'Ces permis visent l’installation, le remplacement ou la modification d’un système — pas les vidanges courantes. L’information est de portée provinciale; confirmez les exigences en vigueur auprès de l’autorité ci-dessus avant d’entreprendre les travaux.',
    cantFindTown: 'Vous ne trouvez pas votre ville? Faites-le-nous savoir.'
  }
};

const CONTACT_EMAIL = 'info@acreageseptic.ca';

module.exports = { PROVINCES, LABELS, CONTACT_EMAIL };