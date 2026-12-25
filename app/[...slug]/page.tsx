import { BusinessModule } from "../components/business-module";
const titles:Record<string,string>={accounts:"บัญชีเงินสดและธนาคาร",personal:"เงินเดือนและบัญชีส่วนตัว",installments:"บัญชีรายงวด","business/tire-shop":"ร้านยาง","business/car-pawn":"จำนำรถ","business/condo":"คอนโด","business/dress-rental":"ร้านเช่าชุด",calendar:"ปฏิทินการเงิน","profit-sharing":"ส่วนแบ่งผู้ร่วมงาน",users:"จัดการผู้ใช้งาน"};
export default async function ModulePage({params}:{params:Promise<{slug:string[]}>}){const{slug}=await params;return <BusinessModule title={titles[slug.join("/")]??"โมดูลการเงิน"}/>}
