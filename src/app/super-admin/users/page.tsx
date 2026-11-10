'use client';
import { LogoutButton } from '../../../components/Shell';
import { UsersAdmin } from '../../../screens/UsersAdmin';
export default function Page() { return (<><UsersAdmin manage="BACK_OFFICE" /><div className="main-pad"><LogoutButton /></div></>); }
