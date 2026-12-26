// The simulation has one held normal-attack state. A second physical
// source must neither queue another attack nor release the first owner.
// Pointer IDs are distinct from the keyboard's single physical F key.
export type AttackInputOwner='keyboard'|number;
export class AttackInputOwnership{
  private owner:AttackInputOwner|null=null;
  begin(owner:AttackInputOwner,gameHeld:boolean){
    // Simulation recovery/reset may have cleared the hold independently.
    if(!gameHeld)this.owner=null;
    if(this.owner!==null||gameHeld)return false;
    this.owner=owner;return true;
  }
  end(owner:AttackInputOwner){
    if(this.owner!==owner)return false;
    this.owner=null;return true;
  }
  clear(){this.owner=null;}
  active(){return this.owner!==null;}
}
