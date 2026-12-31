using System;
using Hydra;
class CombatCheck {
 static void Main(){
  for(int kit=0;kit<128;kit++){
   var b=new Battle(kit);
   for(int slot=0;slot<7;slot++)
    if(b.Heavy(slot)!=((kit&(1<<slot))!=0))throw new Exception("kit mismatch");
   for(int step=0;step<13000&&!b.Over;step++)b.Step(new Command{Fire=true},.05f);
   if(!b.Over)throw new Exception("battle stalled");
   if(kit==1||kit==127)Console.WriteLine("kit {0} time {1} hp {2} boss {3}",kit,b.Time,b.HP,b.Boss);
  }
 }
}
