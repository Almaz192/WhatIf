// What If: all compositions. Each video / test adds ONE import line and ONE <Composition> line here.
import React from "react";
import { Composition } from "remotion";
import { WiCast, WI_CAST_FRAMES } from "./cast/WiCast";
import { WiWorld, WI_WORLD_FRAMES } from "./world/WiWorld";
import { WiAnt1, WI_ANT1_FRAMES } from "./videos/ant/shots1";
import { WiAnt23, WI_ANT23_FRAMES } from "./videos/ant/shots23";
import { WiAnt45, WI_ANT45_FRAMES } from "./videos/ant/shots45";
import { WiAnt, WiAntCaptions, WI_ANT_FRAMES } from "./videos/ant/WiAnt";
import { WiAnt2_5, WI_ANT2_5_FRAMES } from "./videos/ant2/shots5";
import { WiAnt2_1, WI_ANT2_1_FRAMES } from "./videos/ant2/shots1";
import { WiAnt2_23, WI_ANT2_23_FRAMES } from "./videos/ant2/shots23";
import { WiAnt2_4, WI_ANT2_4_FRAMES } from "./videos/ant2/shots4";
import { WiAnt2, WiAnt2Captions, WI_ANT2_FRAMES } from "./videos/ant2/WiAnt2";
import { WiInv, WiInvCaptions, WI_INV_FRAMES } from "./videos/invisible/WiInv";
import { WiLast, WiLastCaptions, WI_LAST_FRAMES } from "./videos/lasthuman/WiLast";
import { WiTen, WiTenCaptions, WI_TEN_FRAMES } from "./videos/tenmil/WiTen";
import { WiSleep, WiSleepCaptions, WI_SLEEP_FRAMES } from "./videos/sleep/WiSleep";
import { WiSpace, WiSpaceCaptions, WI_SPACE_FRAMES } from "./videos/space/WiSpace";
import { WiHole, WiHoleCaptions, WI_HOLE_FRAMES } from "./videos/blackhole/WiHole";
import { WiHoleG, WI_HOLE_G_FRAMES } from "./videos/blackhole/devGarg";
import { WiUsb, WiUsbCaptions, WI_USB_FRAMES } from "./videos/usb/WiUsb";
import { WiDeath, WiDeathCaptions, WI_DEATH_FRAMES } from "./videos/death/WiDeath";
import { WiVault, WiVaultCaptions, WI_VAULT_FRAMES } from "./videos/vault/WiVault";
import { WiLuck, WiLuckCaptions, WI_LUCK_FRAMES } from "./videos/luck/WiLuck";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Empty" component={() => null} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition id="WiCast" component={WiCast} durationInFrames={WI_CAST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiWorld" component={WiWorld} durationInFrames={WI_WORLD_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt1" component={WiAnt1} durationInFrames={WI_ANT1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt23" component={WiAnt23} durationInFrames={WI_ANT23_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt45" component={WiAnt45} durationInFrames={WI_ANT45_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt" component={WiAnt} durationInFrames={WI_ANT_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true }} />
    <Composition id="WiAntCaptions" component={WiAntCaptions} durationInFrames={WI_ANT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt2-5" component={WiAnt2_5} durationInFrames={WI_ANT2_5_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt2-1" component={WiAnt2_1} durationInFrames={WI_ANT2_1_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt2-23" component={WiAnt2_23} durationInFrames={WI_ANT2_23_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt2-4" component={WiAnt2_4} durationInFrames={WI_ANT2_4_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiAnt2" component={WiAnt2} durationInFrames={WI_ANT2_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true }} />
    <Composition id="WiAnt2Captions" component={WiAnt2Captions} durationInFrames={WI_ANT2_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiInv" component={WiInv} durationInFrames={WI_INV_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true }} />
    <Composition id="WiInvCaptions" component={WiInvCaptions} durationInFrames={WI_INV_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiLast" component={WiLast} durationInFrames={WI_LAST_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true }} />
    <Composition id="WiLastCaptions" component={WiLastCaptions} durationInFrames={WI_LAST_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiTen" component={WiTen} durationInFrames={WI_TEN_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true }} />
    <Composition id="WiTenCaptions" component={WiTenCaptions} durationInFrames={WI_TEN_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiSleep" component={WiSleep} durationInFrames={WI_SLEEP_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true, titles: true }} />
    <Composition id="WiSleepCaptions" component={WiSleepCaptions} durationInFrames={WI_SLEEP_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiSpace" component={WiSpace} durationInFrames={WI_SPACE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true, titles: true }} />
    <Composition id="WiSpaceCaptions" component={WiSpaceCaptions} durationInFrames={WI_SPACE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiHole" component={WiHole} durationInFrames={WI_HOLE_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true, titles: true }} />
    <Composition id="WiHoleCaptions" component={WiHoleCaptions} durationInFrames={WI_HOLE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiHoleG" component={WiHoleG} durationInFrames={WI_HOLE_G_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiUsb" component={WiUsb} durationInFrames={WI_USB_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true, titles: true }} />
    <Composition id="WiUsbCaptions" component={WiUsbCaptions} durationInFrames={WI_USB_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiDeath" component={WiDeath} durationInFrames={WI_DEATH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true, titles: true }} />
    <Composition id="WiVault" component={WiVault} durationInFrames={WI_VAULT_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true, titles: true }} />
    <Composition id="WiDeathCaptions" component={WiDeathCaptions} durationInFrames={WI_DEATH_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiVaultCaptions" component={WiVaultCaptions} durationInFrames={WI_VAULT_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="WiLuck" component={WiLuck} durationInFrames={WI_LUCK_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: true, captions: true, titles: true }} />
    <Composition id="WiLuckCaptions" component={WiLuckCaptions} durationInFrames={WI_LUCK_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
