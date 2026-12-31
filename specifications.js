// Справочные модели для демонстрационного каталога. Ключи — марка, тип и класс мощности.
const referenceSources = {
  Energolux: 'https://www.severcon.ru/upload/uf/7d3/jazb3ywbsbiln0qupfj5fvxtbhrpbxso/Katalog_Energolux_split_2025_WEB.pdf',
  Roland: 'https://www.c-o-k.ru/library/catalogs/roland/37347/136198.pdf',
  Kalashnikov: 'https://www.c-o-k.ru/library/catalogs/kalashnikov/38314/141117.pdf',
  Lessar: 'https://lessar.group/wa-content/docs/cat_cond_les25.pdf',
  Tosot: 'https://www.tosot.ru/upload/iblock/7a9/so0a3s4untk1j1ys2gaanyvfwa214ndp.pdf',
  Quattroclima: 'https://www.c-o-k.ru/library/catalogs/quattroclima/38219/140696.pdf',
  Lombardia: 'https://zelen.vsekond.ru/catalog/nastennyie-kondiczioneryi/quattroclima-qv-lo07wabqn-lo07wab/',
  LG: 'https://lg-b2b.ru/upload/iblock/415/jsfdo6eebkuav5j2znsuao1b2u26ksuj/RAC_2026_2_low.pdf',
  LGStandard: 'https://lg-b2b.ru/upload/iblock/6fb/2013-domestic-air-conditioners.pdf'
};

// Номинальная холодо- и теплопроизводительность в кВт, потребление на охлаждении
// в Вт, минимальный шум внутреннего блока в дБ, нижний предел обогрева в °C.
function reference(model, cooling, heating, input, noise, minHeat, source) {
  return {model, cooling, heating, input, noise, minHeat, source};
}

const specifications = {
  Energolux: {
    Обычный: {
      '07': reference('SAS07B4-A', 2.05, 2.15, 640, 23, -7),
      '09': reference('SAS09B4-A', 2.68, 2.76, 830, 23, -7),
      '12': reference('SAS12B4-A', 3.55, 3.65, 1106, 24, -7)
    },
    Инверторный: {
      '07': reference('SAS07Z5-AI', 2.35, 2.4, 720, 21, -15),
      '09': reference('SAS09Z5-AI', 2.7, 2.8, 850, 21, -15),
      '12': reference('SAS12Z5-AI', 3.55, 3.8, 1100, 22, -15)
    }
  },
  Roland: {
    Обычный: {
      '07': reference('FU-07HSS010/N4-IN', 2.23, 2.4, 695, 25.5, -7),
      '09': reference('FU-09HSS010/N4-IN', 2.8, 2.85, 872, 26, -7),
      '12': reference('FU-12HSS010/N6-IN', 3.52, 3.66, 1096, 26, -7)
    },
    Инверторный: {
      '07': reference('FIU-07HSS010/N5-IN', 2.25, 2.45, 697, 22, -15),
      '09': reference('FIU-09HSS010/N5-IN', 2.8, 2.96, 867, 22, -15),
      '12': reference('FIU-12HSS010/N5-IN', 3.55, 3.66, 1106, 23.5, -15)
    }
  },
  Kalashnikov: {
    Обычный: {
      '07': reference('KVAC-07IN-PT1', 2.35, 2.45, 730, 23, -7),
      '09': reference('KVAC-09IN-PT1', 2.6, 2.6, 810, 23, -7),
      '12': reference('KVAC-12IN-PT1', 3.55, 3.6, 1110, 26, -7)
    },
    Инверторный: {
      '07': reference('KVAC-I-07IN-FP1', 2.2, 2.4, 590, 22, -15),
      '09': reference('KVAC-I-09IN-FP1', 2.5, 2.8, 680, 21, -15),
      '12': reference('KVAC-I-12IN-FP1', 3.2, 3.4, 933, 23, -15)
    }
  },
  Lessar: {
    Обычный: {
      '07': reference('LS-H07KFE2', 2.05, 2.34, 639, 26.5, -7),
      '09': reference('LS-H09KFE2', 2.64, 2.64, 821, 26.5, -7),
      '12': reference('LS-H12KFE2', 3.52, 3.66, 1095, 26.5, -7)
    },
    Инверторный: {
      '07': reference('LS-HE07KRE2A', 2.34, 2.43, 730, 22, -15),
      '09': reference('LS-HE09KRE2A', 2.64, 2.93, 823, 22, -15),
      '12': reference('LS-HE12KRE2A', 3.6, 3.71, 1123, 23.5, -15)
    }
  },
  Tosot: {
    Обычный: {
      '07': reference('T07H-SnN2/I', 2.25, 2.3, 700, 25, -15),
      '09': reference('T09H-SnN2/I', 2.55, 2.65, 794, 25, -15),
      '12': reference('T12H-SnN2/I', 3.25, 3.4, 1009, 30, -15)
    },
    Инверторный: {
      '07': reference('T07H-SnE/I', 2.35, 2.5, 680, 24, -15),
      '09': reference('T09H-SnE/I', 2.65, 2.85, 780, 24, -15),
      '12': reference('T12H-SnE/I', 3.5, 3.5, 1080, 24, -15)
    }
  },
  Quattroclima: {
    Обычный: {
      '07': reference('QV-CA07WA', 2.25, 2.35, 700, 25, -15),
      '09': reference('QV-CA09WA', 2.64, 2.78, 821, 26, -15),
      '12': reference('QV-CA12WA', 3.25, 3.4, 1009, 29, -15)
    },
    Инверторный: {
      '07': reference('QV-LO07WAB', 2.05, 2.05, 822, 26, -15, 'Lombardia'),
      '09': reference('QV-M09WBE', 2.64, 2.78, 820, 24, -15),
      '12': reference('QV-M12WBE', 3.52, 3.66, 1095, 24, -15)
    }
  },
  LG: {
    Обычный: {
      '07': reference('G07AHT', 2.05, 2.29, 675, 27, 1, 'LGStandard'),
      '09': reference('G09AHT', 2.58, 2.73, 850, 29, 1, 'LGStandard'),
      '12': reference('G12AHT', 3.37, 3.75, 1100, 32, 1, 'LGStandard')
    },
    Инверторный: {
      '07': reference('TC07GQR.NSAR', 2.14, 2.6, 580, 22, -10),
      '09': reference('TC09GQR.NSAR', 2.5, 3.2, 715, 22, -10),
      '12': reference('TC12GQ.NSJC', 3.5, 4, 1080, 19, -10)
    }
  }
};
