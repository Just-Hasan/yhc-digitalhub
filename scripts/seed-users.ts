import "dotenv/config";
import { prisma } from "../lib/prisma";
import {
    PASSWORD_DEFAULT_KARYAWAN,
    imporKaryawanMassal,
    type BarisImporKaryawan,
} from "../lib/impor-karyawan";

/**
 * Seed Data Karyawan Yayasan Hasnur Centre (YHC)
 * Sumber: Data_Karyawan_YHC_Per_Unit_v2.csv + 1 akun Admin sistem bawaan.
 *
 * Jalankan dengan:
 *   npx tsx scripts/seed-users.ts
 *
 * Catatan pembersihan data otomatis agar aman dari konflik unique MySQL:
 * - 15 karyawan tanpa email diberi email sementara (@pending.hasnurcentre.org).
 * - 1 baris email ganda dilewati (mempertahankan NRP terbaru).
 * - 1 baris NRP ganda diset null agar tidak bentrok constraint @unique.
 */
const KARYAWAN_AWAL: BarisImporKaryawan[] = [
    {
        "nama": "Admin Sekretariat YHC",
        "nrp": "YHC-0001",
        "email": "admin@hasnurcentre.org",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Koordinator Sekretariat",
        "isAdmin": true
    },
    {
        "nama": "DEWI PAMIKATSIH",
        "nrp": "160067",
        "email": "annisagadis90@gmail.com",
        "noTelepon": "+6285330806810",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HELWI MUNTAZAH",
        "nrp": "180152",
        "email": "mahherraelmuntazah@gmail.com",
        "noTelepon": "+6282254873559",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Wakil Kepala Sekolah",
        "isAdmin": false
    },
    {
        "nama": "NOOR HASANAH",
        "nrp": "180153",
        "email": "sanahadzkia56543@gmail.com",
        "noTelepon": "+6282216650063",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NURUL HIKMAH",
        "nrp": "250382",
        "email": "hikmahnurul311ara@gmail.com",
        "noTelepon": "+6287815045866",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NURUL MUFIDAH",
        "nrp": null,
        "email": "nurulmufidah23@gmail.com",
        "noTelepon": "+6289520983538",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RISALATUL ILMIYAH IMRON",
        "nrp": "240370",
        "email": "risalatulilmiyah9799@gmail.com",
        "noTelepon": "+6285755945183",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SANTI SAPRIANTINI",
        "nrp": "160068",
        "email": "santi@hasnurcentre.org",
        "noTelepon": "+6282357078300",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Kepala Sekolah / Ketua Unit KB-TK IT An-Nur",
        "isAdmin": false
    },
    {
        "nama": "SAUDAH",
        "nrp": "160070",
        "email": "sungaiputing89@gmail.com",
        "noTelepon": "+6281331928728",
        "kodeUnitKerja": "TKIT-ANNUR",
        "namaUnitKerja": "KB-TK IT An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ABDULLAH",
        "nrp": "150010",
        "email": "bangdul.abdullah@gmail.com",
        "noTelepon": "+6282255391010",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf Administrasi",
        "isAdmin": false
    },
    {
        "nama": "FATIMAH HASANAH",
        "nrp": "160065",
        "email": "mahbubah.almahbub@gmail.com",
        "noTelepon": "+6285393181056",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HUSNUL KHATIMAH",
        "nrp": null,
        "email": "husnulkhatimah265@gmail.com",
        "noTelepon": "+6283141326674",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MAHFUS AMIN",
        "nrp": "250383",
        "email": "mahfusamin021@gmail.com",
        "noTelepon": "+6282254209657",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD HAFIZ IHSANUL HAQQI",
        "nrp": null,
        "email": "hafizihsan577@gmail.com",
        "noTelepon": "+628971101365",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ILHAM",
        "nrp": "150007",
        "email": "ilham@hasnurcentre.org",
        "noTelepon": "+628991196251",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Kepala Sekolah / Ketua Unit SDIT An-Nur",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD RISKY ZAILANI",
        "nrp": "180139",
        "email": "mriskyzailani@gmail.com",
        "noTelepon": "+6289512644259",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD SALIHIN",
        "nrp": "220286",
        "email": "msalihin173@gmail.com",
        "noTelepon": "+6285705414436",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RIJALI",
        "nrp": "220315",
        "email": "3061756080@mhs.stkipbjm.ac.id",
        "noTelepon": "+6281258134341",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RINDA NORSIFA",
        "nrp": "220316",
        "email": "rindanorsifa@gmail.com",
        "noTelepon": "+6287818203339",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SHELA MALIDA",
        "nrp": "210261",
        "email": "shelamalida70@gmail.com",
        "noTelepon": "+6285754809520",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI NOR HALIZA",
        "nrp": "230338",
        "email": "halizasiti167@gmail.com",
        "noTelepon": "+6282158653212",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI ZAHRA",
        "nrp": null,
        "email": "siti.zahra.sdit-annur@pending.hasnurcentre.org",
        "kodeUnitKerja": "SDIT-ANNUR",
        "namaUnitKerja": "SD Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "AHMAD MUZAKIR",
        "nrp": "230343",
        "email": "ahmadmuzakkir2807@gmail.com",
        "noTelepon": "+6289691515539",
        "kodeUnitKerja": "SMPIT-ANNUR",
        "namaUnitKerja": "SMP Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Wakil Kepala Sekolah / Guru Bahasa Inggris",
        "isAdmin": false
    },
    {
        "nama": "DESVIA ALYA PUTRI JULIA WARDANIS",
        "nrp": "250384",
        "email": "dalyaputrijw25@gmail.com",
        "noTelepon": "+6285750406059",
        "kodeUnitKerja": "SMPIT-ANNUR",
        "namaUnitKerja": "SMP Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Guru IPA",
        "isAdmin": false
    },
    {
        "nama": "MARDHIAH",
        "nrp": "220291",
        "email": "mardhiah339@gmail.com",
        "noTelepon": "+6285786615836",
        "kodeUnitKerja": "SMPIT-ANNUR",
        "namaUnitKerja": "SMP Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Bendahara / Guru IPS",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD FAISAL RIZALLI",
        "nrp": null,
        "email": "faisalrijali123@gmail.com",
        "noTelepon": "+628971736593",
        "kodeUnitKerja": "SMPIT-ANNUR",
        "namaUnitKerja": "SMP Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD FITRIADI",
        "nrp": "220285",
        "email": "fitriadi@hasnurcentre.org",
        "noTelepon": "+6289691292112",
        "kodeUnitKerja": "SMPIT-ANNUR",
        "namaUnitKerja": "SMP Islam Terpadu An-Nur",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Kepala Sekolah / Ketua Unit SMPIT An-Nur",
        "isAdmin": false
    },
    {
        "nama": "RAIDATUL HAYAT",
        "nrp": "170101",
        "email": "raidatulhayat02@gmail.com",
        "noTelepon": "+6282148119077",
        "kodeUnitKerja": "SMPIT-ANNUR",
        "namaUnitKerja": "SMP Islam Terpadu An-Nur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Wakil Kepala Sekolah / Guru Matematika",
        "isAdmin": false
    },
    {
        "nama": "ABDUL KHAIR",
        "nrp": "900389",
        "email": "abdulkhair93779@gmail.com",
        "noTelepon": "+6285752796553",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Laundry / Washer",
        "isAdmin": false
    },
    {
        "nama": "ABDUL RAHMAN",
        "nrp": "70240010",
        "email": "abdul.rahman01091993@gmail.com",
        "noTelepon": "+6281243801117",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ABDUL RASYID",
        "nrp": "901034",
        "email": "rasyidalfarisi148@gmail.com",
        "noTelepon": "+6282155310846",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "ADE SYAPUTRA",
        "nrp": "210251",
        "email": "ade.syaputra26@gmail.com",
        "noTelepon": "+6282276304674",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Guru Bahasa Indonesia",
        "isAdmin": false
    },
    {
        "nama": "ADI JUMADI",
        "nrp": "130130",
        "email": "adijumadigibs@gmail.com",
        "noTelepon": "+6285250469006",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Teacher at Dorm",
        "isAdmin": false
    },
    {
        "nama": "ADIANSYAH",
        "nrp": "140163",
        "email": "adigs.014@gmail.com",
        "noTelepon": "+6285222225606",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf General Service",
        "isAdmin": false
    },
    {
        "nama": "AGUS PURWANTO",
        "nrp": "180148",
        "email": "sagoning61@gmail.com",
        "noTelepon": "+6285249827349",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "AKHMAD RIZQAN",
        "nrp": "250377",
        "email": "akhmadrizqan21@gmail.com",
        "noTelepon": "+628115112214",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf Administrasi",
        "isAdmin": false
    },
    {
        "nama": "AKHMAD SOFIAN",
        "nrp": "901050",
        "email": "akhmadsofiannn09@gmail.com",
        "noTelepon": "+6281934390813",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "ALI MASYKUR",
        "nrp": "220312",
        "email": "alimasykur.ef@gmail.com",
        "noTelepon": "+6281549311308",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Teacher at Dorm",
        "isAdmin": false
    },
    {
        "nama": "ALI RAHMAN",
        "nrp": "70120151",
        "email": "alirahmancandi@gmail.com",
        "noTelepon": "+6285754381598",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "ALIANSYAH",
        "nrp": "130131",
        "email": "aliansyah397@gmail.com",
        "noTelepon": "+6285248757666",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Mechanical Electric",
        "isAdmin": false
    },
    {
        "nama": "ALPIANOR",
        "nrp": "160073",
        "email": "alpianor.gibs@gmail.com",
        "noTelepon": "+6285751059721",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Teacher at Dorm",
        "isAdmin": false
    },
    {
        "nama": "ALYA NORLAILA",
        "nrp": "901048",
        "email": "alyanorlaila07@gmail.com",
        "noTelepon": "+6283861580769",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "ANNISA REZMA SARI",
        "nrp": "250394",
        "email": "annisarzm16@gmail.com",
        "noTelepon": "+62895701222971",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Guru Bahasa Inggris",
        "isAdmin": false
    },
    {
        "nama": "ANTON FAHRUJI",
        "nrp": "70100107",
        "email": "antonfahruji@gmail.com",
        "noTelepon": "+6285821651282",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "AULIA AZHARINA",
        "nrp": "130138",
        "email": "azharina.aulia@gmail.com",
        "noTelepon": "+6287815423330",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Perawat",
        "isAdmin": false
    },
    {
        "nama": "AULYA RACHMADIA MAYTA PUTRI",
        "nrp": "210275",
        "email": "aulyarachmadia@gmail.com",
        "noTelepon": "+6281528926965",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Guru Bahasa Indonesia",
        "isAdmin": false
    },
    {
        "nama": "AWALUDIN",
        "nrp": "120101",
        "email": "awal88403@gmail.com",
        "noTelepon": "+6285654267041",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Taman",
        "isAdmin": false
    },
    {
        "nama": "AWALUDIN",
        "nrp": "170095",
        "email": "awaludin12agnia@gmail.com",
        "noTelepon": "+6281346384460",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Guru Bahasa Inggris",
        "isAdmin": false
    },
    {
        "nama": "AZHARI WAHYO WIDODO",
        "nrp": "150206",
        "email": "azhariwhy@gmail.com",
        "noTelepon": "+6285751059379",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Guru Bahasa Indonesia",
        "isAdmin": false
    },
    {
        "nama": "BAHRIYANTO",
        "nrp": "70100013",
        "email": "nrp.70100013@pending.hasnurcentre.org",
        "noTelepon": "+6285248747374",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "BARIAH",
        "nrp": "150195",
        "email": "nurulqalbiyah64@gmail.com",
        "noTelepon": "+6285849507069",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "BAYU RAMADHAN",
        "nrp": "210253",
        "email": "bayu.ramadhan01@outlook.com",
        "noTelepon": "+6281277580095",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Guru Bimbingan Konseling",
        "isAdmin": false
    },
    {
        "nama": "BURHANI",
        "nrp": "120097",
        "email": "hajiburhanberangas@gmail.com",
        "noTelepon": "+6285252471904",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Cleaning Service",
        "isAdmin": false
    },
    {
        "nama": "DANAH",
        "nrp": "901046",
        "email": "nrp.901046@pending.hasnurcentre.org",
        "noTelepon": "+62895630496266",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "DHARMA BAKTI",
        "nrp": "190187",
        "email": "darmabakti406@gmail.com",
        "noTelepon": "+6282150087966",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "DHEA AMANDA",
        "nrp": "180128",
        "email": "dhea.amanda@gmail.com",
        "noTelepon": "+6283152755883",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "DWI SANTOSO",
        "nrp": "190188",
        "email": "mlatifazizan24@gmail.com",
        "noTelepon": "+6282157207450",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Mechanical Electric",
        "isAdmin": false
    },
    {
        "nama": "ELISA PUTRI",
        "nrp": "180143",
        "email": "elisaputri0004@gmail.com",
        "noTelepon": "+6282252883104",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ELLINA NORMARISDA",
        "nrp": "240354",
        "email": "ellinanormarisdaa@gmail.com",
        "noTelepon": "+6281908265222",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ELMA NADYA",
        "nrp": "600389",
        "email": "elmaa.nadyaa@gmail.com",
        "noTelepon": "+6285388257956",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ENDIK PANJAITAN",
        "nrp": "120086",
        "email": "endiklien@gmail.com",
        "noTelepon": "+6285345078954",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FAHRUDIN",
        "nrp": "120073",
        "email": "fahrudinnasywa@gmail.com",
        "noTelepon": "+6282154933337",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FAJRINA AGUSTIN",
        "nrp": "230325",
        "email": "fajrinaagustin9@gmail.com",
        "noTelepon": "+6285651954716",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FATHYA RIZKY",
        "nrp": "190221",
        "email": "fathyarizky482@gmail.com",
        "noTelepon": "+6282350844743",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FIRDAUS",
        "nrp": "70120156",
        "email": "firdausmasuksurga55@gmail.com",
        "noTelepon": "+6285780523136",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "FITRIYANI",
        "nrp": "200231",
        "email": "fitriyani4768@gmail.com",
        "noTelepon": "+6285159349059",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HAILY SAPUTRA",
        "nrp": "190227",
        "email": "saputrahaily@gmail.com",
        "noTelepon": "+6285393638688",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HARTONY",
        "nrp": "9101012",
        "email": "rezap1701@gmail.com",
        "noTelepon": "+6281522974723",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HERTANDI IFANSYAH",
        "nrp": "180170",
        "email": "hertandi.ifansyah@gmail.com",
        "noTelepon": "+6285710699865",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HIDAYATUR RAHMAN",
        "nrp": "250391",
        "email": "hidayaturrahman1100@gmail.com",
        "noTelepon": "+6281545722213",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "INTAN",
        "nrp": "150021",
        "email": "intan.gibs@gmail.com",
        "noTelepon": "+6285751813308",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "IRA PUSPITA DEWI",
        "nrp": "120084",
        "email": "iraaapd@gmail.com",
        "noTelepon": "+62816283008",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "IRMA DWINA",
        "nrp": "250392",
        "email": "irmadwina7@gmail.com",
        "noTelepon": "+6282285265043",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ISMA IMANDA",
        "nrp": "220300",
        "email": "ismaimanda2@gmail.com",
        "noTelepon": "+6289628384658",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ISTIQAMAH",
        "nrp": "900991",
        "email": "istiqomahisti630@gmail.com",
        "noTelepon": "+6289647790204",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "JAINAL ABIDIN",
        "nrp": "150194",
        "email": "jainaljainal476@gmail.com",
        "noTelepon": "+6285821767329",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "JASMANI",
        "nrp": "900961",
        "email": "mjas1134@gmail.com",
        "noTelepon": "+6281545460883",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "JULIANTO",
        "nrp": "70220043",
        "email": "zenerojulianto@gmail.com",
        "noTelepon": "+6283890983490",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "JUM'AN",
        "nrp": "900924",
        "email": "muhammad15juman@gmail.com",
        "noTelepon": "+62882019581711",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "JUMIATI",
        "nrp": "160075",
        "email": "mariyam95@admin.sma.belajar.id",
        "noTelepon": "+6282150635484",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "JUMIATI (laundry)",
        "nrp": "901005",
        "email": "maulidajumiati28@gmail.com",
        "noTelepon": "+62895414631281",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "KHAIRUN NIKMAH",
        "nrp": "190185",
        "email": "izzudinhamas2107@gmail.com",
        "noTelepon": "+6281521637677",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "KURNIAWAN",
        "nrp": "180176",
        "email": "kurniawanskh@gmail.com",
        "noTelepon": "+62895391417898",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "LASIAH",
        "nrp": "160052",
        "email": "lassiah08@gmail.com",
        "noTelepon": "+6282150086008",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "LUKMAN NUR HAKIM",
        "nrp": "220294",
        "email": "lukmanbadawi19@gmail.com",
        "noTelepon": "+6285780970659",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. ALIF RAMADATU",
        "nrp": "52489",
        "email": "aliframadatu12@gmail.com",
        "noTelepon": "+6281347788502",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. APWAN",
        "nrp": "901003",
        "email": "apwanbjm96@gmail.com",
        "noTelepon": "+6285753435697",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. AZIZ ASAD",
        "nrp": "260406",
        "email": "muh.aziz.as.ad@gmail.com",
        "noTelepon": "+6285748527613",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. EFENDI",
        "nrp": "120104",
        "email": "efendi.gibs@gmail.com",
        "noTelepon": "+6283132723678",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. IBNU HAIKAL JABAR",
        "nrp": "220320",
        "email": "haikaljabs@gmail.com",
        "noTelepon": "+62895410508914",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. RIZKI",
        "nrp": null,
        "email": "mrizkiggs@gmail.com",
        "noTelepon": "+6285754194332",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. SYARIFUDIN",
        "nrp": "220299",
        "email": "syarifudingibs@gmail.com",
        "noTelepon": "+6285849203401",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. ZAINUL WATHANI",
        "nrp": "210256",
        "email": "m.zainul.wathan@gmail.com",
        "noTelepon": "+6287873192902",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MADI",
        "nrp": "901024",
        "email": "ariyanor903@gmail.com",
        "noTelepon": "+6285849288918",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MANESTA EDELWEIS JINGGA",
        "nrp": "220282",
        "email": "ms.nesta.gibs@gmail.com",
        "noTelepon": "+6282311237609",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MARDIAH",
        "nrp": "130146",
        "email": "mardiah@hasnurcentre.org",
        "noTelepon": "+6285784387173",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MARHAMAH",
        "nrp": "160051",
        "email": "amahmarhamah96@gmail.com",
        "noTelepon": "+6285390443044",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MARJUNI",
        "nrp": "900960",
        "email": "ahmad06138@gmail.com",
        "noTelepon": "+6285753986920",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MAS ISDIWARSONO",
        "nrp": "120106",
        "email": "jenajennaira@gmail.com",
        "noTelepon": "+6285387751012",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MAULANA",
        "nrp": "110027",
        "email": "maulanaaini86@gmail.com",
        "noTelepon": "+6285237724570",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MELDA YANTI",
        "nrp": "150001",
        "email": "meldayanti538@gmail.com",
        "noTelepon": "+6285348514852",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MIFTAH MUHAMMAD FARID",
        "nrp": "240349",
        "email": "mmfarid1998@gmail.com",
        "noTelepon": "+6285787366809",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MILADIYAH",
        "nrp": "160055",
        "email": "diyahmiladiyah@gmail.com",
        "noTelepon": "+6285754065979",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MIRA ADELLA",
        "nrp": "210272",
        "email": "miraadella225@gmail.com",
        "noTelepon": "+6288242639838",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MOHAMAD JAILANI",
        "nrp": "70120050",
        "email": "mjailani264@gmail.com",
        "noTelepon": "+6282251663916",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMAD MUSTA'IN",
        "nrp": "150006",
        "email": "mustain@hasnurcentre.org",
        "noTelepon": "+6285725558913",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Ketua Unit / Principal GIBS",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ALFI HIDAYAT",
        "nrp": "130141",
        "email": "m.alfihidayatx@gmail.com",
        "noTelepon": "+6285248270530",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD AMIN",
        "nrp": "140190",
        "email": "amien1410@gmail.com",
        "noTelepon": "+6281280842961",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ANSHORI",
        "nrp": "150208",
        "email": "ikabupewa07@gmail.com",
        "noTelepon": "+6285248366675",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ARSYAD",
        "nrp": "220305",
        "email": "arsyad.arz@gmail.com",
        "noTelepon": "+6282251640938",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD BAYU PAMUNGKAS",
        "nrp": "260405",
        "email": "01muhammadbayu@gmail.com",
        "noTelepon": "+6285601132962",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD IBNU MUSLIM",
        "nrp": "220310",
        "email": "muhammadibnumuslim666@gmail.com",
        "noTelepon": "+6282353340073",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD MULIADI MUGNI",
        "nrp": "901028",
        "email": "tuhabanar115@gmail.com",
        "noTelepon": "+6287778621365",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD NAJMI",
        "nrp": "160050",
        "email": "mhmdnzmi1919@gmail.com",
        "noTelepon": "+6282149853032",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD RAMDHANI",
        "nrp": "250385",
        "email": "ramdhani70121@gmail.com",
        "noTelepon": "+6287779989184",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD RIJALI RIYADI",
        "nrp": "160047",
        "email": "rijali@hasnurcentre.org",
        "noTelepon": "+6285248455845",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Human Capital Manager",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD SOLIHIN",
        "nrp": "901051",
        "email": "muhammadsolihin0676@gmail.com",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ZAMRONY",
        "nrp": "150012",
        "email": "zamrony@hasnurcentre.org",
        "noTelepon": "+6281280450869",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Deputy Director of GIBS",
        "isAdmin": false
    },
    {
        "nama": "MULYADI",
        "nrp": "901009",
        "email": "nabilimung@gmail.com",
        "noTelepon": "+6283862151618",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MURJANI",
        "nrp": "120108",
        "email": "murjani200980@gmail.com",
        "noTelepon": "+6285651282172",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MURJANI (inf)",
        "nrp": null,
        "email": "janimurjani86@gmail.com",
        "noTelepon": "+6285251512189",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUSA",
        "nrp": "120063",
        "email": "muzhakholid@gmail.com",
        "noTelepon": "+6285821127876",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUSTAKIM",
        "nrp": "120056",
        "email": "takimboy8@gmail.com",
        "noTelepon": "+6285247173043",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NADA MAULIDAH RAMERTA",
        "nrp": "210250",
        "email": "nada@hasnurcentre.org",
        "noTelepon": "+62895415472424",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NADLIFATUN SHOLIHAH",
        "nrp": "230339",
        "email": "nadlif.sh22@gmail.com",
        "noTelepon": "+6285829627145",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NANO",
        "nrp": "70100162",
        "email": "gulabatunano@yahoo.com",
        "noTelepon": "+6283141221630",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Security",
        "isAdmin": false
    },
    {
        "nama": "NATALINA EFRIATI",
        "nrp": "901047",
        "email": "nrp.901047@pending.hasnurcentre.org",
        "noTelepon": "+6285751714720",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NAWUGITA UZINAVIA",
        "nrp": "210255",
        "email": "nawugita.u@gmail.com",
        "noTelepon": "+6281528285976",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NIKO RAHMAD APRILYANTO",
        "nrp": "140174",
        "email": "education.niko@gmail.com",
        "noTelepon": "+6285729327896",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NISRINA ADRIYANTHI",
        "nrp": "210273",
        "email": "miss.nisrina9@gmail.com",
        "noTelepon": "+6285787402822",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NOOR SYIFA ILLATI",
        "nrp": "230326",
        "email": "noorsyifaillati02@gmail.com",
        "noTelepon": "+6281549216063",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NOPI ARIANI",
        "nrp": "240355",
        "email": "nopiariani128@gmail.com",
        "noTelepon": "+6281779006186",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NOREMILIA",
        "nrp": "260396",
        "email": "noremiliaa07@gmail.com",
        "noTelepon": "+6289526259411",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NORHADI",
        "nrp": "160063",
        "email": "norhadi224@gmail.com",
        "noTelepon": "+6285654111227",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NORHAYATI",
        "nrp": "900934",
        "email": "hayatiinor92@gmail.com",
        "noTelepon": "+6281258346676",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NORSANI",
        "nrp": "900953",
        "email": "saniahui333@gmail.com",
        "noTelepon": "+6283143872337",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NOVI ARIYANI",
        "nrp": "120076",
        "email": "noviariyani63@gmail.com",
        "noTelepon": "+6282154922357",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NUR ARIEF SHALIHAN",
        "nrp": "600383",
        "email": "ariefshule04@gmail.com",
        "noTelepon": "+6282358254996",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NURMAYANI",
        "nrp": "700390",
        "email": "sugamaya19@gmail.com",
        "noTelepon": "+62895630442846",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NURUL HIKMAH",
        "nrp": "190191",
        "email": "nurulhikmah49@admin.smp.belajar.id",
        "noTelepon": "+6281953004990",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "QUINE ZAHVA NOVENIA",
        "nrp": "260395",
        "email": "zquine94@gmail.com",
        "noTelepon": "+6282331739236",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RAHMADI",
        "nrp": "901016",
        "email": "madirahmadi944@gmail.com",
        "noTelepon": "+62882022145195",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RAHMAT DWI PURWANTO",
        "nrp": "130160",
        "email": "rahmatrdp26@gmail.com",
        "noTelepon": "+6281253135331",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RAMADANI ANSYARI",
        "nrp": "120085",
        "email": "ramasinaga999889@gmail.com",
        "noTelepon": "+6285754359937",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RANDI AHMAD IRWANTO",
        "nrp": "160080",
        "email": "gibs.irwanto@gmail.com",
        "noTelepon": "+6282148830442",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "REJEKI AMALIA",
        "nrp": "150018",
        "email": "rejekiamaliagibs@gmail.com",
        "noTelepon": "+6285248219660",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RINDA SYATWURI PREHATNAWATI",
        "nrp": "140162",
        "email": "rinda.syatwuri30@gmail.com",
        "noTelepon": "+6285233635888",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RINI",
        "nrp": "900932",
        "email": "handilpandan@gmail.com",
        "noTelepon": "+6285189395408",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ROJIHAH",
        "nrp": "210274",
        "email": "rrojihah@gmail.com",
        "noTelepon": "+6281257371515",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SAIPUL",
        "nrp": "901026",
        "email": "saipulrbs05@gmail.com",
        "noTelepon": "+6285787274193",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SALMAN",
        "nrp": "160076",
        "email": "salmanazmiy@gmail.com",
        "noTelepon": "+6285787177001",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SARKAWI",
        "nrp": "150033",
        "email": "hajisarkawi0@gmail.com",
        "noTelepon": "+6285248212423",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Mechanical Electric",
        "isAdmin": false
    },
    {
        "nama": "SARTIKA NOOR RACHMI",
        "nrp": "600384",
        "email": "sartikarachmi2@gmail.com",
        "noTelepon": "+6282357009744",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SIBIAN ILMI",
        "nrp": "160054",
        "email": "konflikkastilsibi@gmail.com",
        "noTelepon": "+6288744329884",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SISWANTO",
        "nrp": "120095",
        "email": "siswanto_aza@yahoo.com",
        "noTelepon": "+6282151545792",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI MUKHALAFATUN",
        "nrp": "230340",
        "email": "sitimukhalafatun12@gmail.com",
        "noTelepon": "+6282256850607",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI NURHALIZA",
        "nrp": "240356",
        "email": "st.nurhaliza274@gmail.com",
        "noTelepon": "+6282253178152",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI ZUBAIDAH",
        "nrp": "240360",
        "email": "sitizubaidah089@gmail.com",
        "noTelepon": "+6281545966209",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SLAMET SANTOSO",
        "nrp": "200239",
        "email": "slametsantoso060477@gmail.com",
        "noTelepon": "+6285247096899",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SULASTRI",
        "nrp": "120075",
        "email": "sulastrigibs@gmail.com",
        "noTelepon": "+6282154965551",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SUPIAN",
        "nrp": "900976",
        "email": "hanjah567@gmail.com",
        "noTelepon": "+6281250533576",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SURIANSYAH",
        "nrp": "900948",
        "email": "suriansyahaljasbud@gmail.com",
        "noTelepon": "+6282252209661",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYA'DILAH MURSYID",
        "nrp": "161004",
        "email": "mursyidalibaba@gmail.com",
        "noTelepon": "+6285787900648",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYAHRIANOOR",
        "nrp": "120113",
        "email": "syahrianorsyahrianor355@gmsil.com",
        "noTelepon": "+6281348844145",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYAIFUL ANWAR",
        "nrp": "901017",
        "email": "pisang.masak1122@gmail.com",
        "noTelepon": "+6281549316392",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYAIFULLAH",
        "nrp": "120088",
        "email": "syaifullahipul1983@gmail.com",
        "noTelepon": "+6285824036994",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYARWANI",
        "nrp": "110043",
        "email": "syarwani.spv@gmail.com",
        "noTelepon": "+6285246778782",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "TONY PRASTIO ARIBOWO",
        "nrp": "160059",
        "email": "tonyprastioaribowo@gmail.com",
        "noTelepon": "+6285298533868",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "WAHADI",
        "nrp": "180150",
        "email": "wahadi.ms0978@gmail.com",
        "noTelepon": "+6281280011003",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "WIDHI ASTUTI",
        "nrp": "190199",
        "email": "widhiastuti22.wa@gmail.com",
        "noTelepon": "+6285328261609",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "WINDA ARIANI",
        "nrp": "170098",
        "email": "windariani165@gmail.com",
        "noTelepon": "+628115046461",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "YULI IRNAWATI",
        "nrp": "240361",
        "email": "yuliirnawati1407@gmail.com",
        "noTelepon": "+6282325204985",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "YULIANA",
        "nrp": "901039",
        "email": "anay68492@gmail.com",
        "noTelepon": "+6285252109864",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ZAHIDA PARIDHATI",
        "nrp": "260397",
        "email": "paridhatizahida@gmail.com",
        "noTelepon": "+6281352884937",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Teacher at Dorm",
        "isAdmin": false
    },
    {
        "nama": "ZAKARIA",
        "nrp": "900989",
        "email": "zakariaaisyah0@gmail.com",
        "noTelepon": "+6285705885578",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ZUNITA",
        "nrp": "901002",
        "email": "zunitazia@gmail.com",
        "noTelepon": "+6288705418244",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ZURAIDA LATIFAH",
        "nrp": "600386",
        "email": "zuraidalatifah03@gmail.com",
        "noTelepon": "+6282157747058",
        "kodeUnitKerja": "GIBS",
        "namaUnitKerja": "SMP-SMA Global Islamic Boarding School",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ABDULLAH ARDI",
        "nrp": "180132",
        "email": "ardiofchemistry@gmail.com",
        "noTelepon": "+6281327693679",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Dosen Program Studi D3 Teknik Informatika",
        "isAdmin": false
    },
    {
        "nama": "ABDULLAH ZEINI",
        "nrp": "250379",
        "email": "abdullahzeini843@gmail.com",
        "noTelepon": "+6285787430938",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Teknisi Perbaikan & Pemeliharaan UPT.PP",
        "isAdmin": false
    },
    {
        "nama": "ADHERA NUR THIANSYAH",
        "nrp": null,
        "email": "adheranurthian5@gmail.com",
        "noTelepon": "+6287727557373",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf Unit Pelayanan Eksternal (UPE)",
        "isAdmin": false
    },
    {
        "nama": "ADITYA JULIANNOOR",
        "nrp": "110041",
        "email": "adityajulianoor04@gmail.com",
        "noTelepon": "+6285248137092",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Cleaning Service",
        "isAdmin": false
    },
    {
        "nama": "AHMAD NURFIDH RAMADHAN",
        "nrp": "230335",
        "email": "ahmadnurfidhr@gmail.com",
        "noTelepon": "+6282236402229",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf Unit Pelayanan Eksternal (UPE)",
        "isAdmin": false
    },
    {
        "nama": "AHMADI MARTA",
        "nrp": "90007",
        "email": "marta@hasnurcentre.org",
        "noTelepon": "+6281345240003",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Wakil Direktur 3",
        "isAdmin": false
    },
    {
        "nama": "AINUN QOMARIAH",
        "nrp": "160056",
        "email": "ayiepolihasnur@gmail.com",
        "noTelepon": "+6287816410414",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf Pusat Penelitian dan Pengabdian Masyarakat (P3M)",
        "isAdmin": false
    },
    {
        "nama": "AKHMAD APRYANDI FIRDAUS",
        "nrp": "250401",
        "email": "apryandiii25@gmail.com",
        "noTelepon": "+6289692200704",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "AKHMAD RAJA SHAUFI",
        "nrp": null,
        "email": "akhmad.raja.shaufi.polihasnur@pending.hasnurcentre.org",
        "noTelepon": "+6282254703045",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Dosen Program Studi D3 Budidaya Tanaman Perkebunan",
        "isAdmin": false
    },
    {
        "nama": "ALI HARUN",
        "nrp": "170096",
        "email": "aliharun88@gmail.com",
        "noTelepon": "+6285268886186",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Wakil Direktur 1",
        "isAdmin": false
    },
    {
        "nama": "ALIYA IZZET BEGOFIEQ ANZA",
        "nrp": null,
        "email": "aliya.izzet.begofieq.anza.polihasnur@pending.hasnurcentre.org",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ALYA PUTRI",
        "nrp": null,
        "email": "alya.putri.polihasnur@pending.hasnurcentre.org",
        "noTelepon": "+6283135595724",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "AMIRILIA INDAYATY",
        "nrp": "260402",
        "email": "amiriliaindayati@gmail.com",
        "noTelepon": "+6282352245586",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Dosen Program Studi D3 Budidaya Tanaman Perkebunan",
        "isAdmin": false
    },
    {
        "nama": "ARI SETIAWAN",
        "nrp": "220284",
        "email": "arsetiawan25@gmail.com",
        "noTelepon": "+6281250134129",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Kepala Biro Administrasi Akademik",
        "isAdmin": false
    },
    {
        "nama": "BAIDATUL MUBIN",
        "nrp": "70100111",
        "email": "baidhatulmubin86@gmail.com",
        "noTelepon": "+6285246787599",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "BAIMY ALEXANDER",
        "nrp": "120116",
        "email": "baimyalexander33@gmail.com",
        "noTelepon": "+6285249899913",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Dosen Program Studi D3 Teknik Otomotif",
        "isAdmin": false
    },
    {
        "nama": "BENY RAHMAN HAKIM",
        "nrp": "170111",
        "email": "benyrh@gmail.com",
        "noTelepon": "+6285710135905",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Dosen Program Studi D3 Teknik Informatika",
        "isAdmin": false
    },
    {
        "nama": "BUDI SANTOSO",
        "nrp": "170107",
        "email": "ayahzakwan2011@gmail.com",
        "noTelepon": "+6282352385677",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf Tenaga Pendidik Program Studi D3 Teknik Otomotif",
        "isAdmin": false
    },
    {
        "nama": "DHIYAA MEUTHIA FAIQAH ERBA",
        "nrp": "260401",
        "email": "dhiyaameuthia1402@gmail.com",
        "noTelepon": "+6287849872534",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "DIMAS SAPUTRA",
        "nrp": null,
        "email": "dimas.saputra.polihasnur@pending.hasnurcentre.org",
        "noTelepon": "+6287874352438",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "EFFENDI",
        "nrp": "200003",
        "email": "efendioke6699@gmail.com",
        "noTelepon": "+6282259121129",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ERIANSYAH",
        "nrp": "130142",
        "email": "eriansyahgibs5@gmail.com",
        "noTelepon": "+6282352603779",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FAUZIANNOR",
        "nrp": "250380",
        "email": "jianfauzi209@gmail.com",
        "noTelepon": "+6281521613141",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FEDDY WANDITYA SETIAWAN",
        "nrp": null,
        "email": "feddy.wanditya.setiawan.polihasnur@pending.hasnurcentre.org",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HAJI AHMAD MAKIE",
        "nrp": "120123",
        "email": "haji.makkie@gmail.com",
        "noTelepon": "+6285248652404",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HAMRANI",
        "nrp": "230329",
        "email": "hamranirani@gmail.com",
        "noTelepon": "+6285343749371",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HARIYANTO",
        "nrp": "70100125",
        "email": "haryhelmi8@gmail.com",
        "noTelepon": "+6285754505434",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HATNIAH",
        "nrp": "180174",
        "email": "hatniah.18@gmail.com",
        "noTelepon": "+6281351145998",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HENDARSYAH ADITYA SAPTARI",
        "nrp": "230803",
        "email": "hendarsyahaditya@gmail.com",
        "noTelepon": "+628112265721",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HERRY ISWAHYUDI",
        "nrp": "170109",
        "email": "19herryiswahyudi@gmail.com",
        "noTelepon": "+628195104199",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HERU SABASTIAN",
        "nrp": "70220041",
        "email": "herubinzaidi@gmail.com",
        "noTelepon": "+6283152259917",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HURUL A'INI SEKAR AZZAHRA",
        "nrp": "240366",
        "email": "hurulsekar8@gmail.com",
        "noTelepon": "+6281255736555",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HUSIN",
        "nrp": "230345",
        "email": "husinn807@gmail.com",
        "noTelepon": "+6283863455721",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "IKHSAN WAHYUDI",
        "nrp": "210278",
        "email": "ikhsanwahyudi1215k@gmail.com",
        "noTelepon": "+6287814688743",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "IRFAN",
        "nrp": "70220040",
        "email": "irfanirfan3102@gmail.com",
        "noTelepon": "+6282256428278",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "JIKI ROMADONI",
        "nrp": "190209",
        "email": "jiki.romadoni@gmail.com",
        "noTelepon": "+6285228333317",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "LINDA RAHMAWATI",
        "nrp": "120119",
        "email": "linda.polihasnur@gmail.com",
        "noTelepon": "+6281521685090",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. FADLI RIDHANI",
        "nrp": "260404",
        "email": "mfadliridhani@student.ub.ac.id",
        "noTelepon": "+6287815155215",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. RADHI",
        "nrp": null,
        "email": "mhmmdradhi31@gmail.com",
        "noTelepon": "+6283143865967",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MAHLIAN NOOR",
        "nrp": "260399",
        "email": "mahliannoor0711@gmail.com",
        "noTelepon": "+6285654888750",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MALEM PAGI SEMBIRING",
        "nrp": "260400",
        "email": "sembiringmalem@gmail.com",
        "noTelepon": "+6281264827535",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MARIYAM",
        "nrp": "130137",
        "email": "maryamrachman@gmail.com",
        "noTelepon": "+6282153644522",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MARJONO",
        "nrp": "8022023",
        "email": "mmarjono418@gmail.com",
        "noTelepon": "+6285820306117",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MILA LUKMANA",
        "nrp": "130147",
        "email": "milalukmana@gmail.com",
        "noTelepon": "+6285248812276",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD AL FARIDHO AWWAL",
        "nrp": "230342",
        "email": "mafaalial@gmail.com",
        "noTelepon": "+6282159049079",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ARIF",
        "nrp": "140177",
        "email": "hasnurcenter79@gmail.com",
        "noTelepon": "+6282350142703",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ARIF RAMDHANI",
        "nrp": null,
        "email": "mariframadhani11@gmail.com",
        "noTelepon": "+6285386785553",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ARSAD AL BANJARI",
        "nrp": "130157",
        "email": "arsyad.polihasnur@gmail.com",
        "noTelepon": "+6285820531583",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD CHOIRUL HUDA SENTOSA",
        "nrp": "250113",
        "email": "hudasentosa10@gmail.com",
        "noTelepon": "+6282243873369",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD FAUZI",
        "nrp": "150199",
        "email": "gitar_community@yahoo.com",
        "noTelepon": "+6285392357464",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD FIRMANSYAH",
        "nrp": "70220039",
        "email": "twinmessi23@gmail.com",
        "noTelepon": "+6285822334251",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD HELMY ABDILLAH",
        "nrp": "170110",
        "email": "helmyabdillah.polihasnur@gmail.com",
        "noTelepon": "+62811519926",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD HIDAYAT",
        "nrp": null,
        "email": "muhammad.hidayat.polihasnur@pending.hasnurcentre.org",
        "noTelepon": "+6281315880770",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD IKHSAN FADILLAH",
        "nrp": null,
        "email": "ikhsanfadillah2404@gmail.com",
        "noTelepon": "+6283863613931",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD RIADI",
        "nrp": "240371",
        "email": "riadi.rd3@gmail.com",
        "noTelepon": "+6285787741885",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD RIZALUN NASHOHA",
        "nrp": "240365",
        "email": "nashoharizal@gmail.com",
        "noTelepon": "+6282129078762",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD WAHYU",
        "nrp": "120213",
        "email": "wahyuokka@yahoo.co.id",
        "noTelepon": "+6285821639551",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ZAKIYYUL FUAD RASYID",
        "nrp": "220287",
        "email": "zakifuadrasyid@gmail.com",
        "noTelepon": "+6281233580460",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NADILA DERYZA SYOFRIN",
        "nrp": "250389",
        "email": "nadiladeryza25@gmail.com",
        "noTelepon": "+6281347072003",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NOOR HERDA SURIYANI",
        "nrp": "230328",
        "email": "herdasuriyani@gmail.com",
        "noTelepon": "+6282252428844",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NOVIA AGUSTINA",
        "nrp": "200244",
        "email": "noviaagustina019@gmail.com",
        "noTelepon": "+6282352768959",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "PRADIPTA HERDINAS",
        "nrp": "180154",
        "email": "dickydelavega2311@gmail.com",
        "noTelepon": "+6285821982986",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "PRAYOGO",
        "nrp": "180134",
        "email": "prayogogogo47@gmail.com",
        "noTelepon": "+6282151421221",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RAHMADI NOOR",
        "nrp": "120153",
        "email": "memed_dc@yahoo.co.id",
        "noTelepon": "+6282350079998",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RIDHA AMALIAH",
        "nrp": "240362",
        "email": "amaliahridha24@gmail.com",
        "noTelepon": "+6283150162205",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RIZQA FAKHRUN NAZIR",
        "nrp": "180175",
        "email": "rizqafakhrunnazir@gmail.com",
        "noTelepon": "+6282353130101",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf BAA & Kesekretariatan",
        "isAdmin": false
    },
    {
        "nama": "RUSYDAN HAKIM",
        "nrp": "200001",
        "email": "rusydanhakim@gmail.com",
        "noTelepon": "+6288705021546",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SAHMIADI MUHTAR",
        "nrp": null,
        "email": "sahmiadimuhtar@gmail.com",
        "noTelepon": "+6282353153414",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Wakar",
        "isAdmin": false
    },
    {
        "nama": "SARDIYANTO",
        "nrp": "120114",
        "email": "sardiyanto.1989@outlook.com",
        "noTelepon": "+6281254902997",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Office Boy",
        "isAdmin": false
    },
    {
        "nama": "SEPTIANOR NUGRAHA",
        "nrp": "260403",
        "email": "septianornugraha@gmail.com",
        "noTelepon": "+6282132299091",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI ZULAIKA",
        "nrp": "230327",
        "email": "stzulaika711@gmail.com",
        "noTelepon": "+6281351319963",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SRI DEVI",
        "nrp": null,
        "email": "isakarera@gmail.com",
        "noTelepon": "+6282251909758",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "TESDIQ PRIGEL KALOKA",
        "nrp": "200234",
        "email": "tesdiq@hasnurcentre.org",
        "noTelepon": "+6287776227831",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Direktur Politeknik Hasnur",
        "isAdmin": false
    },
    {
        "nama": "TIYA DWI NANDA",
        "nrp": "25021704",
        "email": "tiyanandadwi@gmail.com",
        "noTelepon": "+6281348665986",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "WAHYU RIDHONI",
        "nrp": null,
        "email": "wahyu.ridhoni.polihasnur@pending.hasnurcentre.org",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "YAZID AUFAR",
        "nrp": "190224",
        "email": "yazid.aufar.ya@gmail.com",
        "noTelepon": "+6285242264566",
        "kodeUnitKerja": "POLIHASNUR",
        "namaUnitKerja": "Politeknik Hasnur",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "DITA AMALIA MAHMUDAH",
        "nrp": "230322",
        "email": "dita.amaliamahmudah@gmail.com",
        "noTelepon": "+6281936722577",
        "kodeUnitKerja": "BCTI",
        "namaUnitKerja": "Business & Communication Training Institute",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Head of Program & Event Development",
        "isAdmin": false
    },
    {
        "nama": "FATIA RAHMAH",
        "nrp": "52510",
        "email": "fatiafarah845@gmail.com",
        "noTelepon": "+6289655412669",
        "kodeUnitKerja": "BCTI",
        "namaUnitKerja": "Business & Communication Training Institute",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ILHAM",
        "nrp": "210279",
        "email": "ilhammaz@hasnurcentre.org",
        "noTelepon": "+62895634705039",
        "kodeUnitKerja": "BCTI",
        "namaUnitKerja": "Business & Communication Training Institute",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Ketua Unit BCTI",
        "isAdmin": false
    },
    {
        "nama": "JATI SASTRA WINATA",
        "nrp": "52512",
        "email": "jatis483@gmail.com",
        "noTelepon": "+6282214223288",
        "kodeUnitKerja": "BCTI",
        "namaUnitKerja": "Business & Communication Training Institute",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ILHAM",
        "nrp": "52509",
        "email": "muhammadilham25810@gmail.com",
        "noTelepon": "+6283153317110",
        "kodeUnitKerja": "BCTI",
        "namaUnitKerja": "Business & Communication Training Institute",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NUR ELLYANI SELVIA",
        "nrp": "52503",
        "email": "nrellyani.slv@gmail.com",
        "noTelepon": "+6285753000023",
        "kodeUnitKerja": "BCTI",
        "namaUnitKerja": "Business & Communication Training Institute",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "AULIDA MARDIARI",
        "nrp": "52256",
        "email": "aulidamardiari2815@gmail.com",
        "noTelepon": "+6283142149832",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Content Maker & Trainer",
        "isAdmin": false
    },
    {
        "nama": "DANANG BAGUS YUDISTIRA",
        "nrp": "150036",
        "email": "danang@hasnurcentre.org",
        "noTelepon": "+6289519525354",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Ketua Unit HAFECS",
        "isAdmin": false
    },
    {
        "nama": "DENDY VERCELLY WAHYUDJATI",
        "nrp": "52476",
        "email": "dendiajagin@gmail.com",
        "noTelepon": "+6285742895763",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HAFIDZ RIDHA TRY SJAHPUTRA",
        "nrp": "240369",
        "email": "hafidzridha4@gmail.com",
        "noTelepon": "+6282154649336",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUSA ANGGIAT H BUKIT",
        "nrp": "230341",
        "email": "musabukit@gmail.com",
        "noTelepon": "+6282366447772",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NOOR MAULYDA",
        "nrp": "150038",
        "email": "maulyda@hasnurcentre.org",
        "noTelepon": "+6285349331878",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "NUR KHOLIPAH",
        "nrp": "210268",
        "email": "nurkholifahpendgeografiulm@gmail.com",
        "noTelepon": "+6285249455571",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYIFA'AN KAMILA",
        "nrp": "52490",
        "email": "syifakmla@gmail.com",
        "noTelepon": "+6285935077990",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "UBAIDILLAH",
        "nrp": "160064",
        "email": "almughni.student@gmail.com",
        "noTelepon": "+6282330708147",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "YUDHISTIRA ABDI ATMANEGARA",
        "nrp": "110021",
        "email": "qaesarchem13@gmail.com",
        "noTelepon": "+6281952844701",
        "kodeUnitKerja": "HAFECS",
        "namaUnitKerja": "HAFECS (Highly Functioning Education Consulting Services)",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FARIDA HAYATI",
        "nrp": "52251",
        "email": "serindepiti@gmail.com",
        "noTelepon": "+62895366463628",
        "kodeUnitKerja": "HRP",
        "namaUnitKerja": "HAFECS Research and Publication",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RAIHANI RAZIQIN",
        "nrp": "52508",
        "email": "iraraihani28@gmail.com",
        "noTelepon": "+6285971610220",
        "kodeUnitKerja": "HRP",
        "namaUnitKerja": "HAFECS Research and Publication",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Creative Content And Research Assistant",
        "isAdmin": false
    },
    {
        "nama": "AHMAD GUNAWAN NUGROHO",
        "nrp": "250386",
        "email": "ahmadgunawann19@gmail.com",
        "noTelepon": "+62895414557855",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Social Empowerment Program Officer",
        "isAdmin": false
    },
    {
        "nama": "ANI NURAINI",
        "nrp": "240351",
        "email": "aninuraini0607@gmail.com",
        "noTelepon": "+6285707227159",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Head of Sustainability & Youth Development",
        "isAdmin": false
    },
    {
        "nama": "ARDI SETIAWAN",
        "nrp": "220296",
        "email": "setiawan7.as@gmail.com",
        "noTelepon": "+6285821092182",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Digital & Religious Program Officer",
        "isAdmin": false
    },
    {
        "nama": "FATIMAH JAHRATUN NISA",
        "nrp": "230344",
        "email": "fatimahzahra881700@gmail.com",
        "noTelepon": "+6282126378297",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "LENNY ALFIDAYANTI",
        "nrp": "250387",
        "email": "lennyalfidayanti9@gmail.com",
        "noTelepon": "+6285246894563",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. SATRIO AYUBA",
        "nrp": "250393",
        "email": "ayubasatrio@gmail.com",
        "noTelepon": "+6282255271248",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD FAJAR FIRDAUS",
        "nrp": "190217",
        "email": "mfajarfirdaus.3ti@gmail.com",
        "noTelepon": "+6283863518343",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "namaJabatan": "CSR & Community Development",
        "isAdmin": false
    },
    {
        "nama": "PUTRI AMALINA HANDAYANI",
        "nrp": "250408",
        "email": "ptriamalina20@gmail.com",
        "noTelepon": "+6281213084549",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYARIPAH",
        "nrp": "150039",
        "email": "syaripah5@gmail.com",
        "noTelepon": "+6282353147054",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "STAF",
        "namaJabatan": "General Admin & Finance",
        "isAdmin": false
    },
    {
        "nama": "WAWAN PRASETYO",
        "nrp": "220298",
        "email": "wawan@hasnurcentre.org",
        "noTelepon": "+6285158388664",
        "kodeUnitKerja": "PBB",
        "namaUnitKerja": "Pemuda Bakti Banua",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Koordinator / Ketua Unit Pemuda Bakti Banua",
        "isAdmin": false
    },
    {
        "nama": "SITTI KHADIJAH",
        "nrp": "150022",
        "email": "sitti@hasnurcentre.org",
        "noTelepon": "+6281320543656",
        "kodeUnitKerja": "COMPRE",
        "namaUnitKerja": "Compre.id",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Ketua Unit Compre.id",
        "isAdmin": false
    },
    {
        "nama": "MAHRITA",
        "nrp": null,
        "email": "mahritam29@gmail.com",
        "noTelepon": "+6283141647898",
        "kodeUnitKerja": "SIC",
        "namaUnitKerja": "Social Innovation Centre",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "AHMAD SYAIFUDIN",
        "nrp": "160087",
        "email": "syaif@hasnurcentre.org",
        "noTelepon": "+6282250013696",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Photo & Videographer",
        "isAdmin": false
    },
    {
        "nama": "ALDA NAVIRA",
        "nrp": null,
        "email": "naviraalda68@gmail.com",
        "noTelepon": "+6285319262041",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Management Officer",
        "isAdmin": false
    },
    {
        "nama": "BACHRUL ULUUM",
        "nrp": "250390",
        "email": "halo.uluum@gmail.com",
        "noTelepon": "+6282254343425",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Programmer",
        "isAdmin": false
    },
    {
        "nama": "HENGKI DWIYAN HERMAWAN",
        "nrp": "150034",
        "email": "hengki@hasnurcentre.org",
        "noTelepon": "+6287814523808",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Ketua Unit Digitaliz",
        "isAdmin": false
    },
    {
        "nama": "JUNAIDI ABDUL RAHMAN",
        "nrp": "190218",
        "email": "junaidiar.fcb@gmail.com",
        "noTelepon": "+6282352106596",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Programmer",
        "isAdmin": false
    },
    {
        "nama": "M. BAHRIL ILMI",
        "nrp": "220314",
        "email": "mbahrililmi2@gmail.com",
        "noTelepon": "+6281350375976",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Programmer",
        "isAdmin": false
    },
    {
        "nama": "M. FIKRI HAIKAL",
        "nrp": null,
        "email": "fikrie_haykal@yahoo.co.id",
        "noTelepon": "+6285249485065",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD NAZAR ABDILLAH",
        "nrp": "220319",
        "email": "muhammad.nazar.abd20@gmail.com",
        "noTelepon": "+6282254887113",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Programmer",
        "isAdmin": false
    },
    {
        "nama": "NEYSA NISRINA",
        "nrp": "52501",
        "email": "neysa.nisrina@gmail.com",
        "noTelepon": "+6289510008880",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "OKA RAJEB ABDILLAH",
        "nrp": "250381",
        "email": "hans.abdillh05@gmail.com",
        "noTelepon": "+6285654036810",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "QIZHAYA HALIMA TUSSHAFNA",
        "nrp": "220318",
        "email": "qizhayahalimatusshafna@gmail.com",
        "noTelepon": "+6281248480907",
        "kodeUnitKerja": "DIGITALIZ",
        "namaUnitKerja": "Digitaliz",
        "jenjangJabatan": "STAF",
        "namaJabatan": "UI/UX Designer",
        "isAdmin": false
    },
    {
        "nama": "HERRY AZHAR PRADANA",
        "nrp": null,
        "email": "herry.a.pradana@gmail.com",
        "noTelepon": "+6281915522962",
        "kodeUnitKerja": "WLB",
        "namaUnitKerja": "Wetland Box",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI SALIMAH",
        "nrp": "260398",
        "email": "sitisalimah863@gmail.com",
        "noTelepon": "+6282253186548",
        "kodeUnitKerja": "WLB",
        "namaUnitKerja": "Wetland Box",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SRI ANNISA",
        "nrp": "240363",
        "email": "sriannisa1705@gmail.com",
        "noTelepon": "+6285347068231",
        "kodeUnitKerja": "WLB",
        "namaUnitKerja": "Wetland Box",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ADE MAULIDYA MARANTIKA",
        "nrp": null,
        "email": "adeademarantika@gmail.com",
        "noTelepon": "+6283155970261",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Partnership & Event",
        "isAdmin": false
    },
    {
        "nama": "AHMAD HARDI",
        "nrp": null,
        "email": "ahmad.hardi.wls@pending.hasnurcentre.org",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "BUDIONO",
        "nrp": "100114",
        "email": "kingwasy@gmail.com",
        "noTelepon": "+6285787318387",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "EKA BAHZATI",
        "nrp": "240367",
        "email": "bahzatieka@gmail.com",
        "noTelepon": "+6287709306000",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "EKO HARIYADI",
        "nrp": null,
        "email": "eko.hariyadi.wls@pending.hasnurcentre.org",
        "noTelepon": "+6283121986336",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FATHUR ROZAK",
        "nrp": null,
        "email": "rozak9014@gmail.com",
        "noTelepon": "+628970771054",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "GALIH ARIFFANSYAH",
        "nrp": "190186",
        "email": "de.chairman@live.com",
        "noTelepon": "+6281649400430",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. RENALDI",
        "nrp": null,
        "email": "mrenaldi0106@gmail.com",
        "noTelepon": "+6287760539148",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "M. RIZKY PRATAMA",
        "nrp": null,
        "email": "m.rizky.pratama.wls@pending.hasnurcentre.org",
        "noTelepon": "+6285820206055",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MOHD. BAMBANG IRWANUDDINNOOR",
        "nrp": "110016",
        "email": "bambang@hasnurcentre.org",
        "noTelepon": "+6285249663333",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Head of Facility & Operation",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD RIFA'I",
        "nrp": null,
        "email": "muhammad.rifa.i.wls@pending.hasnurcentre.org",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ZAIN MAHBUBY",
        "nrp": "230334",
        "email": "zain@hasnurcentre.org",
        "noTelepon": "+6282149194241",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "KEPALA_UNIT",
        "namaJabatan": "Deputy Director / Koordinator Wetland Square",
        "isAdmin": false
    },
    {
        "nama": "PUTRI QONI 'ATURROHMAH",
        "nrp": "180137",
        "email": "aturrohmahputriqoni@gmail.com",
        "noTelepon": "+6281348616429",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SISWANTO",
        "nrp": null,
        "email": "0507siswanto@gmail.com",
        "noTelepon": "+6289523197015",
        "kodeUnitKerja": "WLS",
        "namaUnitKerja": "Wetland Square",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ALFIAN NUR PUTRA",
        "nrp": "52479",
        "email": "alfiannurputra17@gmail.com",
        "noTelepon": "+62811508171",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Tim Pengawas Proyek",
        "isAdmin": false
    },
    {
        "nama": "DILLA NOVIANA",
        "nrp": "240372",
        "email": "dilla@hasnurcentre.org",
        "noTelepon": "+6281251172520",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "FAIZAL APRILIANSYAH",
        "nrp": "200233",
        "email": "faizalapriliansyah93@gmail.com",
        "noTelepon": "+6281281931512",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HAIRANSYAH",
        "nrp": "52369",
        "email": "hairansyahakhmad88@gmail.com",
        "noTelepon": "+6281398288039",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HASNA MUTIARI SYANI",
        "nrp": "240352",
        "email": "hasnamutia21@gmail.com",
        "noTelepon": "+6281915873048",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "HIZRIAN FARIZ ZHAVIERY",
        "nrp": "230321",
        "email": "rian@hasnurcentre.org",
        "noTelepon": "+6285159949971",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "MUHAMMAD ARIF RAHMAN",
        "nrp": "160072",
        "email": "arif@hasnurcentre.org",
        "noTelepon": "+6281251318166",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "namaJabatan": "Staf Sekretariat",
        "isAdmin": false
    },
    {
        "nama": "NINA RICHI TRESY PUTRI",
        "nrp": "110023",
        "email": "ninanadiaz@yahoo.co.id",
        "noTelepon": "+6281953530572",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "EKSEKUTIF",
        "namaJabatan": "Sekretaris Umum",
        "isAdmin": false
    },
    {
        "nama": "NURHAYATI HAFSAHWATI",
        "nrp": "180118",
        "email": "nurhayatihfw@gmail.com",
        "noTelepon": "+6282352011804",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "RAFIANDI NORFAJRIN",
        "nrp": "180172",
        "email": "rafiandi863@gmail.com",
        "noTelepon": "+6281649720718",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SITI SARIPAH NOVIYANTI",
        "nrp": "210270",
        "email": "sitin466@gmail.com",
        "noTelepon": "+6281298706245",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "SYARIF",
        "nrp": "110018",
        "email": "syarief.hg@gmail.com",
        "noTelepon": "+6282351819292",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "TSAQIF AHMAD RIFWANDA",
        "nrp": "190202",
        "email": "sayatsaqif@gmail.com",
        "noTelepon": "+6289608563499",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "VINANDA EKA WULANDARI",
        "nrp": "250378",
        "email": "vinandaekawulandary@gmail.com",
        "noTelepon": "+62895615982506",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "YANI HADIYANI",
        "nrp": "100011",
        "email": "yani@hasnurcentre.org",
        "noTelepon": "+6285774748216",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "STAF",
        "isAdmin": false
    },
    {
        "nama": "ZULFIKAR ALIMUDDIN",
        "nrp": "150003",
        "email": "zulfikar@hasnurcentre.org",
        "noTelepon": "+6281218897330",
        "kodeUnitKerja": "SEKRE",
        "namaUnitKerja": "Sekretariat Yayasan",
        "jenjangJabatan": "EKSEKUTIF",
        "namaJabatan": "Direktur Eksekutif",
        "isAdmin": false
    }
];

async function main() {
    console.log(
        `Memulai impor ${KARYAWAN_AWAL.length} karyawan YHC (mohon tunggu proses hashing password)...`,
    );
    const mulai = Date.now();

    const hasil = await imporKaryawanMassal(
        KARYAWAN_AWAL,
        PASSWORD_DEFAULT_KARYAWAN,
    );

    const durasiDetik = ((Date.now() - mulai) / 1000).toFixed(1);
    console.log(
        `OK Impor Karyawan selesai dalam ${durasiDetik}s: ${hasil.berhasilDibuat} dibuat, ${hasil.berhasilDiperbarui} diperbarui.`,
    );
    console.log(`Password default akun baru: ${PASSWORD_DEFAULT_KARYAWAN}`);

    const ringkasanUnit = new Map<string, number>();
    for (const item of hasil.detail) {
        const kode = item.unitKerja ?? "TANPA_UNIT";
        ringkasanUnit.set(kode, (ringkasanUnit.get(kode) ?? 0) + 1);
    }
    console.log("Ringkasan per unit:");
    for (const [kode, jumlah] of Array.from(ringkasanUnit.entries()).sort()) {
        console.log(` - ${kode}: ${jumlah} orang`);
    }
}

main()
    .catch((err) => {
        console.error("Gagal menjalankan seed-users:", err);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
