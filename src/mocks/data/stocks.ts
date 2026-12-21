import { findMockWarehouse, mockWarehouses } from '@/mocks/data/warehouses'
import { mockItems } from '@/mocks/data/items'

// 재고 행
export type MockStock = {
  id: number
  itemId: number
  warehouseId: number
  quantity: number
  // 낙관적 락 버전 (조정할 때마다 1 증가)
  version: number
}

// 화면 응답용 이동 유형 (원장 movement_type + reference_type을 서버가 계산한 값)
export type MockMovementType = 'INBOUND' | 'OUTBOUND' | 'FIELD_OUTBOUND' | 'ADJUST'

export type MockReferenceType =
  'PURCHASE_ORDER' | 'SALES_ORDER' | 'FIELD_OUTBOUND' | 'MANUAL_ADJUSTMENT'

export type MockMovement = {
  id: number
  stockId: number
  itemId: number
  warehouseId: number
  movementType: MockMovementType
  deltaQuantity: number
  previousQuantity: number
  newQuantity: number
  referenceType: MockReferenceType
  referenceId: number | null
  referenceNumber: string | null
  // 조정,현장 출고는 코드(DAMAGE, REPAIR 등), 입고,출고는 표시 문구
  reason: string
  memo: string | null
  actorUserId: number
  inputMethod: 'BARCODE_SCAN' | 'MANUAL' | null
  unitPrice: number | null
  createdAt: string
}

// 창고별 SKU + 비활성 부품 재고 몇 건
type StockSeed = [warehouseName: string, rows: string[]]

const STOCK_SEEDS: StockSeed[] = [
  [
    '서울 창고',
    [
      'ENG-OIL-5W30-1L:245 ENG-OIL-5W30-4L:120 ENG-OIL-0W20-4L:55 MIS-OIL-ATF-4L:35',
      'GEAR-OIL-75W90-1L:22 OIL-FLT-001:432 AIR-FLT-002:285 CAB-FLT-003:190 FUEL-FLT-004:95',
      'SPK-PLG-IRD-04:18 SPK-PLG-PLT-04:42 IGN-COIL-V6-01:28 PLG-CBL-SET-01:35',
      'BRK-PAD-FR-001:18 BRK-PAD-RR-001:65 BRK-DSC-FR-001:22 BRK-DSC-RR-001:18',
      'BRK-CAL-FR-001:14 BRK-FLU-DOT4-1L:88 CLT-DSK-MED-01:24 CLT-CVR-MED-01:17',
      'TIM-BLT-V6-02:32 CV-JNT-FR-01:11 DRV-SHF-RR-01:8 SHK-ABS-FR-11:18 SHK-ABS-RR-11:22',
      'SPR-COL-FR-01:14 TIE-ROD-LH-01:25 STB-LNK-FR-01:28 BAT-12V-60:22 BAT-12V-80:16',
      'HLT-LED-LH-01:12 TLT-LED-LH-01:14 RLY-12V-30A-01:0 O2-SNS-UP-01:25 WPR-BLD-24:120',
      'WPR-BLD-20:0 TIR-205-55-16:28 TIR-225-45-17:22 WSH-FLU-2L:145 ENG-OIL-15W40-4L:12',
      'WPR-BLD-22:0',
    ],
  ],
  [
    '부산 창고',
    [
      'ENG-OIL-5W30-1L:37 ENG-OIL-5W30-4L:120 ENG-OIL-0W20-4L:55 MIS-OIL-ATF-4L:34',
      'GEAR-OIL-75W90-1L:22 OIL-FLT-001:432 AIR-FLT-002:285 CAB-FLT-003:190 FUEL-FLT-004:95',
      'SPK-PLG-IRD-04:18 SPK-PLG-PLT-04:42 IGN-COIL-V6-01:29 PLG-CBL-SET-01:34',
      'BRK-PAD-FR-001:7 BRK-PAD-RR-001:65 BRK-DSC-FR-001:22 BRK-DSC-RR-001:18',
      'BRK-CAL-FR-001:12 BRK-FLU-DOT4-1L:88 CLT-DSK-MED-01:23 CLT-CVR-MED-01:0',
      'TIM-BLT-V6-02:32 CV-JNT-FR-01:11 DRV-SHF-RR-01:8 SHK-ABS-FR-11:19 SHK-ABS-RR-11:22',
      'SPR-COL-FR-01:13 TIE-ROD-LH-01:25 STB-LNK-FR-01:28 BAT-12V-60:22 BAT-12V-80:17',
      'HLT-LED-LH-01:11 TLT-LED-LH-01:13 RLY-12V-30A-01:0 O2-SNS-UP-01:25 WPR-BLD-24:120',
      'WPR-BLD-20:0 TIR-205-55-16:28 TIR-225-45-17:22 WSH-FLU-2L:145 ENG-OIL-15W40-4L:4',
    ],
  ],
  [
    '대전 창고',
    [
      'ENG-OIL-5W30-1L:250 ENG-OIL-5W30-4L:116 ENG-OIL-0W20-4L:56 MIS-OIL-ATF-4L:36',
      'GEAR-OIL-75W90-1L:21 OIL-FLT-001:431 AIR-FLT-002:284 CAB-FLT-003:194 FUEL-FLT-004:92',
      'SPK-PLG-IRD-04:18 SPK-PLG-PLT-04:41 IGN-COIL-V6-01:31 PLG-CBL-SET-01:36',
      'BRK-PAD-FR-001:18 BRK-PAD-RR-001:66 BRK-DSC-FR-001:0 BRK-DSC-RR-001:20',
      'BRK-CAL-FR-001:12 BRK-FLU-DOT4-1L:88 CLT-DSK-MED-01:28 CLT-CVR-MED-01:16',
      'TIM-BLT-V6-02:30 CV-JNT-FR-01:10 DRV-SHF-RR-01:8 SHK-ABS-FR-11:19 SHK-ABS-RR-11:24',
      'SPR-COL-FR-01:15 TIE-ROD-LH-01:24 STB-LNK-FR-01:29 BAT-12V-60:21 BAT-12V-80:17',
      'HLT-LED-LH-01:10 TLT-LED-LH-01:15 RLY-12V-30A-01:0 O2-SNS-UP-01:24 WPR-BLD-24:120',
      'WPR-BLD-20:0 TIR-205-55-16:18 TIR-225-45-17:21 WSH-FLU-2L:148',
    ],
  ],
  [
    '대구 창고',
    [
      'ENG-OIL-5W30-1L:245 ENG-OIL-5W30-4L:120 ENG-OIL-0W20-4L:55 MIS-OIL-ATF-4L:36',
      'GEAR-OIL-75W90-1L:22 OIL-FLT-001:432 AIR-FLT-002:285 CAB-FLT-003:190 FUEL-FLT-004:95',
      'SPK-PLG-IRD-04:18 SPK-PLG-PLT-04:42 IGN-COIL-V6-01:26 PLG-CBL-SET-01:36',
      'BRK-PAD-FR-001:18 BRK-PAD-RR-001:65 BRK-DSC-FR-001:22 BRK-DSC-RR-001:18',
      'BRK-CAL-FR-001:18 BRK-FLU-DOT4-1L:88 CLT-DSK-MED-01:25 CLT-CVR-MED-01:19',
      'TIM-BLT-V6-02:32 CV-JNT-FR-01:11 DRV-SHF-RR-01:9 SHK-ABS-FR-11:17 SHK-ABS-RR-11:0',
      'SPR-COL-FR-01:15 TIE-ROD-LH-01:25 STB-LNK-FR-01:28 BAT-12V-60:22 BAT-12V-80:14',
      'HLT-LED-LH-01:13 TLT-LED-LH-01:15 RLY-12V-30A-01:0 O2-SNS-UP-01:12 WPR-BLD-24:120',
      'WPR-BLD-20:0 TIR-205-55-16:28 TIR-225-45-17:22 WSH-FLU-2L:145',
    ],
  ],
  [
    '광주 창고',
    [
      'ENG-OIL-5W30-1L:239 ENG-OIL-5W30-4L:126 ENG-OIL-0W20-4L:54 MIS-OIL-ATF-4L:36',
      'GEAR-OIL-75W90-1L:24 OIL-FLT-001:431 AIR-FLT-002:286 CAB-FLT-003:0 FUEL-FLT-004:99',
      'SPK-PLG-IRD-04:17 SPK-PLG-PLT-04:45 IGN-COIL-V6-01:30 PLG-CBL-SET-01:36',
      'BRK-PAD-FR-001:17 BRK-PAD-RR-001:64 BRK-DSC-FR-001:20 BRK-DSC-RR-001:15',
      'BRK-CAL-FR-001:15 BRK-FLU-DOT4-1L:90 CLT-DSK-MED-01:20 CLT-CVR-MED-01:16',
      'TIM-BLT-V6-02:33 CV-JNT-FR-01:11 DRV-SHF-RR-01:9 SHK-ABS-FR-11:18 SHK-ABS-RR-11:24',
      'SPR-COL-FR-01:12 TIE-ROD-LH-01:27 STB-LNK-FR-01:30 BAT-12V-60:36 BAT-12V-80:6',
      'HLT-LED-LH-01:11 TLT-LED-LH-01:12 RLY-12V-30A-01:0 O2-SNS-UP-01:27 WPR-BLD-24:120',
      'WPR-BLD-20:0 TIR-205-55-16:29 TIR-225-45-17:24 WSH-FLU-2L:167',
    ],
  ],
  [
    '서울 강남지점',
    [
      'OIL-FLT-001:144 AIR-FLT-002:84 BRK-PAD-FR-001:20 BRK-PAD-RR-001:30',
      'BRK-FLU-DOT4-1L:51 BAT-12V-60:9 WPR-BLD-24:48 WSH-FLU-2L:95 ENG-OIL-5W30-1L:0',
      'WPR-BLD-22:3',
    ],
  ],
  [
    '서울 서초지점',
    [
      'ENG-OIL-5W30-1L:110 AIR-FLT-002:32 BRK-PAD-RR-001:47 BRK-FLU-DOT4-1L:92 BAT-12V-60:0',
      'SPK-PLG-IRD-04:55 WPR-BLD-24:25 WPR-BLD-20:56 WSH-FLU-2L:0',
    ],
  ],
  [
    '서울 송파지점',
    [
      'ENG-OIL-5W30-4L:90 OIL-FLT-001:155 AIR-FLT-002:180 CAB-FLT-003:25 BRK-PAD-FR-001:71',
      'BRK-PAD-RR-001:61 BAT-12V-60:6 SPK-PLG-IRD-04:43 WPR-BLD-20:38 TIR-205-55-16:28',
    ],
  ],
  [
    '서울 강동지점',
    [
      'ENG-OIL-5W30-1L:123 ENG-OIL-0W20-4L:10 OIL-FLT-001:83 AIR-FLT-002:128 CAB-FLT-003:0',
      'BRK-PAD-RR-001:28 SPK-PLG-IRD-04:12 WPR-BLD-24:71 WPR-BLD-20:2',
    ],
  ],
  [
    '서울 마포지점',
    [
      'ENG-OIL-0W20-4L:37 OIL-FLT-001:163 CAB-FLT-003:132 BRK-PAD-FR-001:25',
      'BRK-PAD-RR-001:72 BRK-FLU-DOT4-1L:46 BAT-12V-60:15 SPK-PLG-IRD-04:60 WSH-FLU-2L:147',
      'TIR-205-55-16:31',
    ],
  ],
  [
    '서울 영등포지점',
    [
      'ENG-OIL-0W20-4L:51 OIL-FLT-001:119 BRK-FLU-DOT4-1L:102 BAT-12V-60:28',
      'SPK-PLG-IRD-04:51 WPR-BLD-20:58 TIR-205-55-16:14',
    ],
  ],
  [
    '서울 구로지점',
    [
      'ENG-OIL-5W30-1L:104 ENG-OIL-5W30-4L:80 ENG-OIL-0W20-4L:40 AIR-FLT-002:180',
      'BRK-PAD-FR-001:36 BRK-PAD-RR-001:30 BAT-12V-60:21 SPK-PLG-IRD-04:48 WPR-BLD-20:42',
      'WSH-FLU-2L:21',
    ],
  ],
  [
    '서울 강서지점',
    [
      'ENG-OIL-5W30-4L:82 OIL-FLT-001:113 AIR-FLT-002:152 CAB-FLT-003:58 BRK-PAD-RR-001:59',
      'WSH-FLU-2L:150 TIR-205-55-16:12',
    ],
  ],
  [
    '서울 노원지점',
    [
      'ENG-OIL-5W30-1L:147 OIL-FLT-001:111 AIR-FLT-002:146 CAB-FLT-003:58',
      'BRK-FLU-DOT4-1L:67 BAT-12V-60:26 WPR-BLD-20:89 WSH-FLU-2L:13 TIR-205-55-16:60',
    ],
  ],
  [
    '서울 성북지점',
    [
      'ENG-OIL-5W30-1L:150 ENG-OIL-0W20-4L:13 CAB-FLT-003:82 BRK-PAD-FR-001:68',
      'BRK-PAD-RR-001:42 BRK-FLU-DOT4-1L:88 SPK-PLG-IRD-04:0 WPR-BLD-24:114 WSH-FLU-2L:127',
      'TIR-205-55-16:43',
    ],
  ],
  [
    '서울 은평지점',
    [
      'ENG-OIL-5W30-1L:126 OIL-FLT-001:233 AIR-FLT-002:0 CAB-FLT-003:25 BRK-PAD-FR-001:5',
      'BRK-PAD-RR-001:55 WPR-BLD-24:112 WPR-BLD-20:86 WSH-FLU-2L:80 TIR-205-55-16:36',
    ],
  ],
  [
    '서울 관악지점',
    ['OIL-FLT-001:0 AIR-FLT-002:180 BRK-FLU-DOT4-1L:98 SPK-PLG-IRD-04:49 WPR-BLD-24:43'],
  ],
  [
    '서울 장안평지점',
    [
      'ENG-OIL-5W30-1L:147 ENG-OIL-5W30-4L:18 ENG-OIL-0W20-4L:60 OIL-FLT-001:63',
      'AIR-FLT-002:72 BRK-FLU-DOT4-1L:43 BAT-12V-60:40 SPK-PLG-IRD-04:20 WPR-BLD-24:44',
      'WSH-FLU-2L:69',
    ],
  ],
  [
    '서울 용산지점',
    [
      'AIR-FLT-002:19 BRK-PAD-FR-001:41 BRK-PAD-RR-001:17 BRK-FLU-DOT4-1L:102 BAT-12V-60:25',
      'WPR-BLD-24:0 WPR-BLD-20:68',
    ],
  ],
  [
    '서울 광진지점',
    [
      'ENG-OIL-5W30-1L:107 ENG-OIL-0W20-4L:22 OIL-FLT-001:232 AIR-FLT-002:166',
      'CAB-FLT-003:107 BRK-PAD-FR-001:50 BAT-12V-60:30 WPR-BLD-24:47 WSH-FLU-2L:18',
      'TIR-205-55-16:60',
    ],
  ],
  [
    '성남 분당지점',
    [
      'ENG-OIL-5W30-1L:57 ENG-OIL-5W30-4L:42 OIL-FLT-001:188 AIR-FLT-002:139 CAB-FLT-003:70',
      'BRK-PAD-FR-001:32 BRK-PAD-RR-001:21 SPK-PLG-IRD-04:27 WPR-BLD-20:38 TIR-205-55-16:36',
    ],
  ],
  [
    '수원 영통지점',
    [
      'ENG-OIL-0W20-4L:20 OIL-FLT-001:71 AIR-FLT-002:82 CAB-FLT-003:125 SPK-PLG-IRD-04:36',
      'WPR-BLD-20:13',
    ],
  ],
  [
    '수원 장안지점',
    ['ENG-OIL-0W20-4L:28 BRK-PAD-FR-001:64 BRK-PAD-RR-001:38 WPR-BLD-24:28 WPR-BLD-20:49'],
  ],
  [
    '용인 수지지점',
    [
      'AIR-FLT-002:94 CAB-FLT-003:98 BRK-PAD-FR-001:61 SPK-PLG-IRD-04:20 WPR-BLD-24:120',
      'WPR-BLD-20:10',
    ],
  ],
  [
    '용인 기흥지점',
    ['ENG-OIL-5W30-4L:86 OIL-FLT-001:162 BRK-PAD-RR-001:70 BAT-12V-60:0 TIR-205-55-16:40'],
  ],
  [
    '고양 일산지점',
    ['OIL-FLT-001:162 BRK-FLU-DOT4-1L:45 BAT-12V-60:45 SPK-PLG-IRD-04:17 WPR-BLD-24:47'],
  ],
  [
    '부천 중동지점',
    [
      'ENG-OIL-5W30-1L:7 ENG-OIL-5W30-4L:33 AIR-FLT-002:154 BRK-PAD-FR-001:31',
      'BRK-PAD-RR-001:72 BAT-12V-60:10 WPR-BLD-24:115 WPR-BLD-20:61 WSH-FLU-2L:103',
      'TIR-205-55-16:52',
    ],
  ],
  [
    '안양 평촌지점',
    [
      'ENG-OIL-5W30-1L:105 ENG-OIL-5W30-4L:50 ENG-OIL-0W20-4L:31 AIR-FLT-002:0',
      'CAB-FLT-003:114 BRK-PAD-FR-001:75 BRK-PAD-RR-001:75 BRK-FLU-DOT4-1L:56 WPR-BLD-24:3',
      'WPR-BLD-20:77',
    ],
  ],
  [
    '화성 동탄지점',
    ['ENG-OIL-5W30-4L:37 ENG-OIL-0W20-4L:56 SPK-PLG-IRD-04:29 WPR-BLD-24:8', 'TIR-205-55-16:51'],
  ],
  [
    '평택 비전지점',
    ['AIR-FLT-002:162 BRK-PAD-FR-001:57 BRK-PAD-RR-001:34 BAT-12V-60:4 SPK-PLG-IRD-04:43'],
  ],
  [
    '의정부 민락지점',
    [
      'ENG-OIL-0W20-4L:50 OIL-FLT-001:226 AIR-FLT-002:141 CAB-FLT-003:76 BRK-PAD-FR-001:30',
      'TIR-205-55-16:25',
    ],
  ],
  [
    '남양주 다산지점',
    ['ENG-OIL-5W30-1L:119 ENG-OIL-0W20-4L:60 AIR-FLT-002:180 WPR-BLD-24:52 WPR-BLD-20:43'],
  ],
  [
    '김포 장기지점',
    [
      'ENG-OIL-5W30-1L:14 ENG-OIL-5W30-4L:72 OIL-FLT-001:190 BRK-PAD-FR-001:36',
      'BRK-PAD-RR-001:0 BRK-FLU-DOT4-1L:67 BAT-12V-60:18 WPR-BLD-24:87 WPR-BLD-20:26',
      'TIR-205-55-16:28',
    ],
  ],
  [
    '파주 운정지점',
    [
      'ENG-OIL-5W30-4L:68 AIR-FLT-002:161 CAB-FLT-003:48 BAT-12V-60:2 WSH-FLU-2L:124',
      'TIR-205-55-16:37',
    ],
  ],
  [
    '인천 송도지점',
    ['ENG-OIL-0W20-4L:60 AIR-FLT-002:64 BRK-PAD-FR-001:61 SPK-PLG-IRD-04:34 WPR-BLD-20:84'],
  ],
  [
    '인천 부평지점',
    [
      'ENG-OIL-5W30-1L:53 OIL-FLT-001:164 CAB-FLT-003:58 BRK-PAD-RR-001:43 WPR-BLD-20:40',
      'WSH-FLU-2L:150 TIR-205-55-16:23',
    ],
  ],
  [
    '인천 구월지점',
    [
      'OIL-FLT-001:156 AIR-FLT-002:90 CAB-FLT-003:84 BRK-PAD-RR-001:0 WPR-BLD-24:0',
      'TIR-205-55-16:24',
    ],
  ],
  [
    '인천 청라지점',
    [
      'ENG-OIL-5W30-4L:20 OIL-FLT-001:156 BRK-PAD-FR-001:0 BRK-PAD-RR-001:44',
      'BRK-FLU-DOT4-1L:51 SPK-PLG-IRD-04:40 WPR-BLD-20:0',
    ],
  ],
  [
    '춘천 석사지점',
    [
      'ENG-OIL-5W30-1L:70 ENG-OIL-5W30-4L:55 OIL-FLT-001:212 AIR-FLT-002:58',
      'BRK-FLU-DOT4-1L:35 SPK-PLG-IRD-04:8 WPR-BLD-24:107 WPR-BLD-20:22 TIR-205-55-16:7',
    ],
  ],
  [
    '원주 무실지점',
    [
      'ENG-OIL-5W30-4L:43 OIL-FLT-001:228 BRK-PAD-RR-001:61 WPR-BLD-24:103 WPR-BLD-20:10',
      'WSH-FLU-2L:79 TIR-205-55-16:36',
    ],
  ],
  [
    '강릉 교동지점',
    [
      'ENG-OIL-5W30-1L:132 ENG-OIL-5W30-4L:60 OIL-FLT-001:160 AIR-FLT-002:146',
      'CAB-FLT-003:125 BRK-PAD-FR-001:41 BRK-PAD-RR-001:42 BRK-FLU-DOT4-1L:82 BAT-12V-60:34',
      'WSH-FLU-2L:87',
    ],
  ],
  [
    '부산 광안리지점',
    [
      'ENG-OIL-5W30-4L:52 AIR-FLT-002:172 BRK-FLU-DOT4-1L:6 WPR-BLD-20:33 WSH-FLU-2L:86',
      'TIR-205-55-16:37',
    ],
  ],
  [
    '부산 해운대지점',
    ['ENG-OIL-5W30-1L:89 ENG-OIL-5W30-4L:90 WPR-BLD-24:86 WPR-BLD-20:27 TIR-205-55-16:56'],
  ],
  [
    '부산 서면지점',
    [
      'ENG-OIL-5W30-4L:35 ENG-OIL-0W20-4L:28 CAB-FLT-003:72 BRK-PAD-FR-001:0 BAT-12V-60:24',
      'WPR-BLD-20:35 WSH-FLU-2L:76 TIR-205-55-16:40',
    ],
  ],
  [
    '부산 사상지점',
    [
      'ENG-OIL-5W30-1L:118 ENG-OIL-5W30-4L:0 OIL-FLT-001:157 CAB-FLT-003:93',
      'BRK-FLU-DOT4-1L:0 BAT-12V-60:25 SPK-PLG-IRD-04:60 TIR-205-55-16:37',
    ],
  ],
  [
    '부산 동래지점',
    [
      'ENG-OIL-5W30-4L:9 ENG-OIL-0W20-4L:48 BRK-PAD-FR-001:29 BRK-FLU-DOT4-1L:105',
      'BAT-12V-60:39 WPR-BLD-20:80 WSH-FLU-2L:88 TIR-205-55-16:58',
    ],
  ],
  [
    '부산 하단지점',
    [
      'ENG-OIL-5W30-1L:116 ENG-OIL-0W20-4L:43 CAB-FLT-003:20 BRK-PAD-FR-001:23',
      'BRK-PAD-RR-001:60 SPK-PLG-IRD-04:20',
    ],
  ],
  [
    '부산 명지지점',
    ['ENG-OIL-5W30-1L:3 OIL-FLT-001:176 BRK-PAD-FR-001:39 SPK-PLG-IRD-04:33 WPR-BLD-20:52'],
  ],
  [
    '울산 삼산지점',
    ['ENG-OIL-0W20-4L:20 OIL-FLT-001:131 BAT-12V-60:45 WSH-FLU-2L:0 TIR-205-55-16:32'],
  ],
  [
    '울산 무거지점',
    [
      'ENG-OIL-5W30-1L:142 ENG-OIL-0W20-4L:47 OIL-FLT-001:150 AIR-FLT-002:129',
      'BRK-PAD-RR-001:55 BRK-FLU-DOT4-1L:41 BAT-12V-60:33 WPR-BLD-24:84 WPR-BLD-20:99',
      'WSH-FLU-2L:33',
    ],
  ],
  [
    '울산 호계지점',
    [
      'ENG-OIL-0W20-4L:0 OIL-FLT-001:183 CAB-FLT-003:98 BRK-FLU-DOT4-1L:77 BAT-12V-60:12',
      'WPR-BLD-24:84 WPR-BLD-20:38',
    ],
  ],
  [
    '창원 상남지점',
    [
      'ENG-OIL-0W20-4L:9 OIL-FLT-001:196 CAB-FLT-003:126 BRK-PAD-FR-001:6 BRK-PAD-RR-001:56',
      'BAT-12V-60:24 WSH-FLU-2L:31',
    ],
  ],
  [
    '창원 마산지점',
    [
      'ENG-OIL-5W30-4L:80 OIL-FLT-001:230 BRK-PAD-FR-001:25 BRK-PAD-RR-001:29',
      'BRK-FLU-DOT4-1L:49 BAT-12V-60:25 WPR-BLD-24:53 WPR-BLD-20:64 WSH-FLU-2L:22',
      'TIR-205-55-16:53',
    ],
  ],
  [
    '김해 장유지점',
    [
      'ENG-OIL-0W20-4L:36 OIL-FLT-001:240 AIR-FLT-002:155 CAB-FLT-003:100 BRK-PAD-FR-001:39',
      'BRK-FLU-DOT4-1L:23 BAT-12V-60:32 WPR-BLD-24:120 TIR-205-55-16:17',
    ],
  ],
  [
    '진주 평거지점',
    [
      'ENG-OIL-5W30-4L:11 ENG-OIL-0W20-4L:4 OIL-FLT-001:0 CAB-FLT-003:132 BAT-12V-60:0',
      'WPR-BLD-24:90 TIR-205-55-16:3',
    ],
  ],
  [
    '양산 물금지점',
    [
      'ENG-OIL-5W30-1L:92 ENG-OIL-5W30-4L:50 ENG-OIL-0W20-4L:49 OIL-FLT-001:0',
      'CAB-FLT-003:64 BAT-12V-60:42 SPK-PLG-IRD-04:40 WPR-BLD-24:65 WPR-BLD-20:25',
    ],
  ],
  [
    '광주 상무지점',
    ['ENG-OIL-5W30-1L:114 ENG-OIL-5W30-4L:75 CAB-FLT-003:116 BRK-PAD-FR-001:42', 'WSH-FLU-2L:108'],
  ],
  [
    '광주 수완지점',
    ['ENG-OIL-0W20-4L:7 OIL-FLT-001:182 AIR-FLT-002:162 BAT-12V-60:12 WPR-BLD-24:61'],
  ],
  [
    '광주 첨단지점',
    [
      'ENG-OIL-5W30-1L:105 ENG-OIL-0W20-4L:56 BRK-PAD-FR-001:17 BRK-PAD-RR-001:25',
      'BRK-FLU-DOT4-1L:76 BAT-12V-60:45 WPR-BLD-24:51 WPR-BLD-20:102 WSH-FLU-2L:79',
    ],
  ],
  [
    '전주 효자지점',
    [
      'ENG-OIL-5W30-4L:87 OIL-FLT-001:179 AIR-FLT-002:74 BRK-PAD-RR-001:54',
      'BRK-FLU-DOT4-1L:98 BAT-12V-60:42 SPK-PLG-IRD-04:10 WPR-BLD-20:38 WSH-FLU-2L:131',
      'TIR-205-55-16:42',
    ],
  ],
  [
    '군산 수송지점',
    [
      'ENG-OIL-5W30-1L:111 ENG-OIL-5W30-4L:5 ENG-OIL-0W20-4L:0 OIL-FLT-001:207',
      'BRK-PAD-FR-001:66 BRK-FLU-DOT4-1L:40 WPR-BLD-24:104 WPR-BLD-20:0 TIR-205-55-16:3',
    ],
  ],
  [
    '순천 연향지점',
    [
      'ENG-OIL-5W30-4L:0 ENG-OIL-0W20-4L:44 AIR-FLT-002:145 CAB-FLT-003:76 BRK-PAD-RR-001:0',
      'BAT-12V-60:0 WPR-BLD-24:38 WSH-FLU-2L:66',
    ],
  ],
  [
    '여수 학동지점',
    [
      'ENG-OIL-5W30-1L:76 ENG-OIL-0W20-4L:51 CAB-FLT-003:50 BRK-PAD-FR-001:18',
      'BRK-PAD-RR-001:8 BAT-12V-60:19 SPK-PLG-IRD-04:57 WPR-BLD-24:13 WPR-BLD-20:21',
    ],
  ],
  [
    '제주 노형지점',
    [
      'ENG-OIL-5W30-1L:100 ENG-OIL-0W20-4L:17 OIL-FLT-001:104 AIR-FLT-002:126',
      'BRK-FLU-DOT4-1L:57 BAT-12V-60:27 SPK-PLG-IRD-04:0 WPR-BLD-20:51 WSH-FLU-2L:36',
      'TIR-205-55-16:7',
    ],
  ],
  [
    '대전 둔산지점',
    [
      'ENG-OIL-5W30-4L:5 BAT-12V-60:45 WPR-BLD-24:54 WPR-BLD-20:82 WSH-FLU-2L:53',
      'TIR-205-55-16:31',
    ],
  ],
  [
    '대전 유성지점',
    [
      'ENG-OIL-5W30-1L:100 ENG-OIL-5W30-4L:45 BRK-PAD-RR-001:19 BAT-12V-60:25 WPR-BLD-20:89',
      'WSH-FLU-2L:70 TIR-205-55-16:26',
    ],
  ],
  [
    '대전 대흥지점',
    ['ENG-OIL-0W20-4L:17 AIR-FLT-002:123 BRK-PAD-RR-001:48 BAT-12V-60:28 TIR-205-55-16:43'],
  ],
  [
    '세종 나성지점',
    [
      'ENG-OIL-5W30-4L:46 ENG-OIL-0W20-4L:20 OIL-FLT-001:80 CAB-FLT-003:121',
      'BRK-PAD-FR-001:42 BRK-PAD-RR-001:58 BRK-FLU-DOT4-1L:90 BAT-12V-60:36 WPR-BLD-24:40',
      'TIR-205-55-16:3',
    ],
  ],
  [
    '청주 율량지점',
    [
      'ENG-OIL-5W30-4L:48 OIL-FLT-001:172 CAB-FLT-003:52 BRK-PAD-FR-001:64',
      'BRK-PAD-RR-001:28 BAT-12V-60:34 SPK-PLG-IRD-04:0 WPR-BLD-24:89 WSH-FLU-2L:81',
    ],
  ],
  [
    '청주 가경지점',
    [
      'ENG-OIL-5W30-1L:55 ENG-OIL-0W20-4L:23 OIL-FLT-001:225 BRK-PAD-FR-001:45',
      'SPK-PLG-IRD-04:31 WPR-BLD-24:40 WPR-BLD-20:0 TIR-205-55-16:14',
    ],
  ],
  [
    '충주 연수지점',
    [
      'OIL-FLT-001:123 BRK-FLU-DOT4-1L:74 BAT-12V-60:8 WPR-BLD-20:98 WSH-FLU-2L:125',
      'TIR-205-55-16:17',
    ],
  ],
  [
    '천안 불당지점',
    [
      'ENG-OIL-5W30-4L:38 ENG-OIL-0W20-4L:29 OIL-FLT-001:229 AIR-FLT-002:133',
      'BRK-PAD-RR-001:50 BRK-FLU-DOT4-1L:51 SPK-PLG-IRD-04:38 WPR-BLD-24:67 WPR-BLD-20:15',
      'WSH-FLU-2L:64',
    ],
  ],
  [
    '천안 두정지점',
    [
      'ENG-OIL-0W20-4L:50 AIR-FLT-002:174 CAB-FLT-003:0 BRK-PAD-FR-001:41',
      'BRK-FLU-DOT4-1L:83 BAT-12V-60:30 WPR-BLD-24:95 WPR-BLD-20:15 TIR-205-55-16:46',
    ],
  ],
  [
    '아산 배방지점',
    ['ENG-OIL-5W30-4L:69 ENG-OIL-0W20-4L:60 BAT-12V-60:6 WPR-BLD-24:57 WSH-FLU-2L:150'],
  ],
  [
    '서산 예천지점',
    [
      'ENG-OIL-5W30-1L:92 ENG-OIL-5W30-4L:38 OIL-FLT-001:221 CAB-FLT-003:76',
      'BRK-PAD-RR-001:41 BAT-12V-60:21 SPK-PLG-IRD-04:20',
    ],
  ],
  [
    '대구 수성지점',
    [
      'ENG-OIL-5W30-4L:4 OIL-FLT-001:197 AIR-FLT-002:124 CAB-FLT-003:101 BRK-PAD-RR-001:75',
      'WPR-BLD-20:98 WSH-FLU-2L:137',
    ],
  ],
  [
    '대구 동성로지점',
    ['ENG-OIL-5W30-1L:94 ENG-OIL-0W20-4L:53 BRK-PAD-FR-001:50 BAT-12V-60:15 WPR-BLD-24:103'],
  ],
  [
    '대구 칠곡지점',
    [
      'ENG-OIL-5W30-1L:143 OIL-FLT-001:233 AIR-FLT-002:60 CAB-FLT-003:119 BRK-PAD-FR-001:67',
      'BRK-FLU-DOT4-1L:4 WPR-BLD-24:6 WPR-BLD-20:73 TIR-205-55-16:29',
    ],
  ],
  [
    '대구 상인지점',
    [
      'ENG-OIL-5W30-4L:38 ENG-OIL-0W20-4L:49 OIL-FLT-001:201 BRK-PAD-FR-001:44',
      'BRK-PAD-RR-001:25 SPK-PLG-IRD-04:20 WPR-BLD-24:117 WPR-BLD-20:37 WSH-FLU-2L:50',
      'TIR-205-55-16:32',
    ],
  ],
  [
    '대구 율하지점',
    [
      'ENG-OIL-0W20-4L:52 BRK-PAD-FR-001:31 BRK-FLU-DOT4-1L:6 BAT-12V-60:45 WPR-BLD-24:106',
      'WPR-BLD-20:82 WSH-FLU-2L:85',
    ],
  ],
  [
    '포항 양덕지점',
    [
      'ENG-OIL-0W20-4L:8 OIL-FLT-001:0 AIR-FLT-002:131 CAB-FLT-003:109 BRK-PAD-FR-001:0',
      'BAT-12V-60:0 WPR-BLD-20:23 WSH-FLU-2L:93 TIR-205-55-16:18',
    ],
  ],
  [
    '구미 인동지점',
    ['OIL-FLT-001:150 BRK-PAD-FR-001:38 BAT-12V-60:22 SPK-PLG-IRD-04:57 TIR-205-55-16:31'],
  ],
  [
    '경주 황성지점',
    [
      'ENG-OIL-5W30-1L:88 ENG-OIL-5W30-4L:26 ENG-OIL-0W20-4L:31 BRK-PAD-FR-001:72',
      'SPK-PLG-IRD-04:31 WPR-BLD-24:120',
    ],
  ],
  [
    '안동 옥동지점',
    [
      'ENG-OIL-5W30-4L:38 ENG-OIL-0W20-4L:60 OIL-FLT-001:27 AIR-FLT-002:55 CAB-FLT-003:38',
      'BRK-PAD-RR-001:64 BRK-FLU-DOT4-1L:3 BAT-12V-60:33 WPR-BLD-20:60',
    ],
  ],
]

const itemIdBySku = new Map(mockItems.map((item) => [item.sku, item.id]))
const warehouseIdByName = new Map(mockWarehouses.map((warehouse) => [warehouse.name, warehouse.id]))

// 새로고침하면 처음 상태로 돌아간다
export const mockStocks: MockStock[] = STOCK_SEEDS.flatMap(([warehouseName, rows]) =>
  rows
    .join(' ')
    .split(' ')
    .map((entry) => {
      const [sku = '', quantity = '0'] = entry.split(':')
      return {
        itemId: itemIdBySku.get(sku) ?? 0,
        warehouseId: warehouseIdByName.get(warehouseName) ?? 0,
        quantity: Number(quantity),
      }
    }),
)
  .filter((stock) => stock.itemId > 0 && stock.warehouseId > 0)
  .map((stock, index) => ({ id: 1001 + index, ...stock, version: 0 }))

// 이동 이력: 재고 행마다 고정된 난수로 (새로고침해도 같은 이력)

function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648
    return state / 2147483648
  }
}

const KST_OFFSET_MS = 9 * 60 * 60 * 1000

// 오늘(KST) 기준 days일 전 hour:minute (KST) → "2026-12-07T10:42:00+09:00"
function kstDateTime(daysAgo: number, hour: number, minute: number): string {
  const todayKst = new Date(Date.now() + KST_OFFSET_MS)
  const date = new Date(
    Date.UTC(todayKst.getUTCFullYear(), todayKst.getUTCMonth(), todayKst.getUTCDate() - daysAgo),
  )
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.toISOString().slice(0, 10)}T${pad(hour)}:${pad(minute)}:${pad((hour * 7 + minute * 13) % 60)}+09:00`
}

function buildMovements(): MockMovement[] {
  const movements: BaseMovement[] = []
  mockStocks.forEach((stock) => {
    const random = seededRandom(stock.id)
    const isBranch = findMockWarehouse(stock.warehouseId)?.type === 'BRANCH'
    const count = 1 + Math.floor(random() * 5)
    for (let index = 0; index < count; index += 1) {
      const roll = random()
      // 첫 이력은 입고, 이후는 출고(지점은 현장 출고),입고,조정
      const movementType: MockMovementType =
        index === 0 || roll < 0.3
          ? 'INBOUND'
          : roll < 0.75
            ? isBranch
              ? 'FIELD_OUTBOUND'
              : 'OUTBOUND'
            : 'ADJUST'
      const size = 1 + Math.floor(random() * (movementType === 'ADJUST' ? 5 : 30))
      const deltaQuantity =
        movementType === 'INBOUND' || (movementType === 'ADJUST' && random() < 0.5) ? size : -size
      // 오래된 것부터: 첫 이력은 60~90일 전, 이후는 그보다 최근
      const daysAgo = Math.max(0, Math.floor(90 - (index + random()) * (88 / count)))
      movements.push({
        id: 0,
        stockId: stock.id,
        itemId: stock.itemId,
        warehouseId: stock.warehouseId,
        movementType,
        deltaQuantity,
        createdAt: kstDateTime(daysAgo, 9 + Math.floor(random() * 9), Math.floor(random() * 60)),
      })
    }
  })
  // 일시 순서대로 id를 매기고 작업번호,사유,처리자,변경 전후 수량을 채운다
  const enriched = movements
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.stockId - b.stockId)
    .map((movement, index) => enrichMovement({ ...movement, id: 50001 + index }, index))
  const recent = buildRecentBranchFieldOutbounds(50001 + enriched.length)
  return withRunningQuantity(
    [...enriched, ...recent].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() || a.id - b.id,
    ),
  )
}

// DA-02 지점 대시보드 확인용: 서울 강남지점(창고 102, BR001 · BR003)의 오늘 · 최근 7일 현장 출고
// 한 작업번호에 부품이 여러 개인 경우(오늘 WO 두 번째)를 넣어 건수(작업번호)와 행 수가 다르게 한다
type RecentFieldOutboundSeed = [
  daysAgo: number,
  time: string,
  sku: string,
  quantity: number,
  reason: 'REPAIR' | 'REPLACEMENT' | 'INSPECTION' | 'OTHER',
  actorUserId: number,
  workOrder: number,
  memo?: string,
]

const DASHBOARD_BRANCH_WAREHOUSE_ID = 102

const RECENT_FIELD_OUTBOUND_SEEDS: RecentFieldOutboundSeed[] = [
  [0, '10:42', 'BRK-PAD-FR-001', 2, 'REPAIR', 5, 9],
  [0, '10:05', 'OIL-FLT-001', 3, 'REPLACEMENT', 5, 8],
  [0, '09:48', 'AIR-FLT-002', 3, 'REPLACEMENT', 5, 8],
  [0, '09:20', 'WSH-FLU-2L', 2, 'INSPECTION', 5, 7],
  [0, '09:02', 'WPR-BLD-24', 2, 'REPLACEMENT', 4, 6],
  [1, '16:30', 'BAT-12V-60', 1, 'REPLACEMENT', 5, 5],
  [1, '11:12', 'BRK-FLU-DOT4-1L', 2, 'REPAIR', 5, 4],
  [2, '15:40', 'BRK-PAD-RR-001', 2, 'REPAIR', 5, 3],
  [2, '10:15', 'OIL-FLT-001', 4, 'REPLACEMENT', 5, 2],
  [4, '11:00', 'WSH-FLU-2L', 1, 'OTHER', 4, 1, '고객 차량 워셔액 보충 서비스'],
  [5, '13:05', 'ENG-OIL-5W30-1L', 6, 'REPLACEMENT', 5, 0],
  [6, '09:40', 'BAT-12V-60', 2, 'REPLACEMENT', 5, -1],
]

function buildRecentBranchFieldOutbounds(firstId: number): MockMovement[] {
  return RECENT_FIELD_OUTBOUND_SEEDS.flatMap(
    ([daysAgo, time, sku, quantity, reason, actorUserId, workOrder, memo], index) => {
      const item = mockItems.find((candidate) => candidate.sku === sku)
      const stock = mockStocks.find(
        (candidate) =>
          candidate.warehouseId === DASHBOARD_BRANCH_WAREHOUSE_ID && candidate.itemId === item?.id,
      )
      if (!item || !stock) return []
      const [hour = 9, minute = 0] = time.split(':').map(Number)
      const createdAt = kstDateTime(daysAgo, hour, minute)
      return [
        {
          id: firstId + index,
          stockId: stock.id,
          itemId: item.id,
          warehouseId: stock.warehouseId,
          movementType: 'FIELD_OUTBOUND' as const,
          deltaQuantity: -quantity,
          // 변경 전후 수량은 withRunningQuantity가 채운다
          previousQuantity: 0,
          newQuantity: 0,
          referenceType: 'FIELD_OUTBOUND' as const,
          referenceId: null,
          // 작업번호는 제출마다 하나 (IV-10). 목업 형식 WO-연도-일련번호
          referenceNumber: `WO-${createdAt.slice(0, 4)}-${String(9100 + workOrder).padStart(4, '0')}`,
          reason,
          memo: memo ?? null,
          actorUserId,
          inputMethod: 'BARCODE_SCAN' as const,
          unitPrice: item.unitPrice,
          createdAt,
        },
      ]
    },
  )
}

// 처리자 (mocks/data/users의 id). 999는 사용자 정보가 없는 과거 이력 예시
const ACTOR = {
  HQ_MANAGER: 2,
  HQ_STAFF: 3,
  BRANCH_MANAGER: 4,
  BRANCH_STAFF: 5,
  BRANCH_MECHANIC: 6,
  UNKNOWN: 999,
} as const

const FIELD_REASONS = ['REPLACEMENT', 'REPAIR', 'REPLACEMENT', 'INSPECTION', 'OTHER'] as const
const ADJUST_REASONS = ['STOCKTAKE', 'DAMAGE', 'MISSING_RECEIPT', 'RETURN', 'OTHER'] as const
const ADJUST_MEMOS: Record<string, string | null> = {
  STOCKTAKE: '월말 실사 결과 반영',
  DAMAGE: '하역 중 외박스 파손, 폐기 처리',
  MISSING_RECEIPT: '입고 누락분 보정',
  RETURN: null,
  OTHER: '전산 오입력 정정 (전표 확인 완료)',
}

let poSequence = 0
// 같은 날 같은 권역 창고에 들어온 입고는 한 구매 주문의 품목으로 묶는다 (같은 부품이 또 오면 새 주문)
const openPurchaseOrders = new Map<string, { id: number; itemIds: Set<number> }>()

function toPurchaseOrderId(base: BaseMovement): number {
  const key = `${base.warehouseId}-${base.createdAt.slice(0, 10)}`
  const current = openPurchaseOrders.get(key)
  if (current && !current.itemIds.has(base.itemId)) {
    current.itemIds.add(base.itemId)
    return current.id
  }
  poSequence += 1
  openPurchaseOrders.set(key, { id: poSequence, itemIds: new Set([base.itemId]) })
  return poSequence
}
let soSequence = 0
let woSequence = 0
let adjSequence = 0

type BaseMovement = Pick<
  MockMovement,
  'id' | 'stockId' | 'itemId' | 'warehouseId' | 'movementType' | 'deltaQuantity' | 'createdAt'
>

function enrichMovement(base: BaseMovement, index: number): MockMovement {
  const isBranch = findMockWarehouse(base.warehouseId)?.type === 'BRANCH'
  const common = {
    ...base,
    previousQuantity: 0,
    newQuantity: 0,
    memo: null,
    inputMethod: null,
    unitPrice: null,
  }
  if (base.movementType === 'INBOUND') {
    // 권역 창고는 발주(PO) 입고, 지점은 발주 요청(SO) 도착 입고
    if (isBranch) {
      soSequence += 1
      return {
        ...common,
        referenceType: 'SALES_ORDER',
        referenceId: soSequence,
        referenceNumber: `SO-2026-${String(soSequence).padStart(4, '0')}`,
        reason: '지점 도착 입고',
        actorUserId: ACTOR.BRANCH_STAFF,
      }
    }
    const poId = toPurchaseOrderId(base)
    return {
      ...common,
      referenceType: 'PURCHASE_ORDER',
      referenceId: poId,
      referenceNumber: `PO-2026-${String(poId).padStart(4, '0')}`,
      reason: '발주 입고',
      actorUserId: ACTOR.HQ_STAFF,
    }
  }
  if (base.movementType === 'OUTBOUND') {
    soSequence += 1
    return {
      ...common,
      referenceType: 'SALES_ORDER',
      referenceId: soSequence,
      referenceNumber: `SO-2026-${String(soSequence).padStart(4, '0')}`,
      reason: '지점 출고',
      actorUserId: ACTOR.HQ_MANAGER,
    }
  }
  if (base.movementType === 'FIELD_OUTBOUND') {
    woSequence += 1
    const reason = FIELD_REASONS[index % FIELD_REASONS.length] ?? 'REPLACEMENT'
    const monthDay = base.createdAt.slice(5, 10).replace('-', '')
    const item = mockItems.find((candidate) => candidate.id === base.itemId)
    return {
      ...common,
      referenceType: 'FIELD_OUTBOUND',
      referenceId: null,
      // 사유 기타는 작업번호 없이 (과거 누락 예시)
      referenceNumber:
        reason === 'OTHER' ? null : `WO-${monthDay}-${String(woSequence).padStart(4, '0')}`,
      reason,
      memo: reason === 'OTHER' ? '고객 차량 워셔액 보충 서비스' : null,
      actorUserId: index % 4 === 0 ? ACTOR.BRANCH_MANAGER : ACTOR.BRANCH_MECHANIC,
      inputMethod: index % 6 === 4 ? 'MANUAL' : 'BARCODE_SCAN',
      unitPrice: item?.unitPrice ?? null,
    }
  }
  const reason = ADJUST_REASONS[index % ADJUST_REASONS.length] ?? 'STOCKTAKE'
  adjSequence += 1
  return {
    ...common,
    referenceType: 'MANUAL_ADJUSTMENT',
    referenceId: null,
    referenceNumber: toAdjustmentNumber(base.createdAt, adjSequence),
    reason,
    memo: ADJUST_MEMOS[reason] ?? null,
    actorUserId: index % 13 === 0 ? ACTOR.UNKNOWN : ACTOR.HQ_MANAGER,
  }
}

// 재고 조정 작업번호 (목업 형식: ADJ-연도-일련번호). 실제 번호는 서버가 부여
export function toAdjustmentNumber(createdAt: string, sequence: number): string {
  return `ADJ-${createdAt.slice(0, 4)}-${String(sequence).padStart(4, '0')}`
}

// 현재고에서 거꾸로 더듬어 변경 전후 수량을 채운다
function withRunningQuantity(movements: MockMovement[]): MockMovement[] {
  const running = new Map(mockStocks.map((stock) => [stock.id, stock.quantity]))
  for (let index = movements.length - 1; index >= 0; index -= 1) {
    const movement = movements[index]
    if (!movement) continue
    const after = running.get(movement.stockId) ?? 0
    movement.newQuantity = after
    movement.previousQuantity = after - movement.deltaQuantity
    running.set(movement.stockId, movement.previousQuantity)
  }
  return movements
}

export const mockMovements: MockMovement[] = buildMovements()
