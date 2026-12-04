using System.Collections.Generic;
using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    Camera cam;
    bool draggingPiece;
    PuzzleBlock selected;
    Vector3 dragStartWorld;
    int startGridX, startGridZ;

    static readonly HashSet<Vector2Int> BoardCells = new HashSet<Vector2Int> {
        new Vector2Int(-1,-1),new Vector2Int(0,-1),new Vector2Int(1,-1),
        new Vector2Int(-1,0),new Vector2Int(0,0),new Vector2Int(1,0),
        new Vector2Int(-1,1),new Vector2Int(0,1),new Vector2Int(1,1),
        new Vector2Int(0,2),new Vector2Int(0,-2)
    };
    static readonly Dictionary<string, string> DoorColors = new Dictionary<string, string> {
        {"W_-1_0","Red"},{"E_1_-1","Yellow"},{"N_0_2","Cyan"}
    };
    readonly List<PuzzleBlock> pieces = new List<PuzzleBlock>();

    void Start() {
        Application.targetFrameRate=60;
        // The camera is authored in ProjectSetup. Never reposition, rotate, zoom, or restyle it here.
        cam=Camera.main;
        if(cam==null) cam=FindObjectOfType<Camera>();
        pieces.AddRange(FindObjectsOfType<PuzzleBlock>());
    }

    void Update() {
        if(Input.touchCount>=2) { CancelPieceDrag(); return; }
        if(Input.touchCount==1) {
            Touch t=Input.GetTouch(0);
            if(t.phase==TouchPhase.Began) BeginPieceDrag(t.position);
            else if(t.phase==TouchPhase.Moved && draggingPiece) DragPiece(t.position);
            else if(t.phase==TouchPhase.Ended || t.phase==TouchPhase.Canceled) EndPieceDrag();
            return;
        }
        if(Input.GetMouseButtonDown(0)) BeginPieceDrag(Input.mousePosition);
        if(Input.GetMouseButton(0) && draggingPiece) DragPiece(Input.mousePosition);
        if(Input.GetMouseButtonUp(0)) EndPieceDrag();
    }

    void BeginPieceDrag(Vector2 screen) {
        if(cam==null) return;
        Ray ray=cam.ScreenPointToRay(screen);
        if(Physics.Raycast(ray,out RaycastHit hit,100f)) {
            selected=hit.collider.GetComponent<PuzzleBlock>();
            if(selected!=null) {
                draggingPiece=true; startGridX=selected.gridX; startGridZ=selected.gridZ;
                Plane plane=new Plane(Vector3.up,new Vector3(0,selected.transform.position.y,0));
                if(plane.Raycast(ray,out float enter)) dragStartWorld=ray.GetPoint(enter);
            }
        }
    }

    void DragPiece(Vector2 screen) {
        if(selected==null || cam==null) return;
        Ray ray=cam.ScreenPointToRay(screen);
        Plane plane=new Plane(Vector3.up,new Vector3(0,selected.transform.position.y,0));
        if(!plane.Raycast(ray,out float enter)) return;
        Vector3 point=ray.GetPoint(enter), delta=point-dragStartWorld;
        int dx=Mathf.RoundToInt(delta.x), dz=Mathf.RoundToInt(delta.z);
        if(selected.width>1) dz=0;
        if(selected.height>1) dx=0;
        if(selected.width==1 && selected.height==1) {
            if(Mathf.Abs(delta.x)>=Mathf.Abs(delta.z)) dz=0; else dx=0;
        }
        MoveBySteps(dx,dz);
    }

    void MoveBySteps(int dx,int dz) {
        if(selected==null) return;
        int targetX=startGridX+dx, targetZ=startGridZ+dz;
        int count=Mathf.Max(Mathf.Abs(targetX-selected.gridX),Mathf.Abs(targetZ-selected.gridZ));
        int stepx=targetX==selected.gridX?0:(targetX>selected.gridX?1:-1);
        int stepz=targetZ==selected.gridZ?0:(targetZ>selected.gridZ?1:-1);
        for(int i=0;i<count;i++) {
            int nx=selected.gridX+stepx, nz=selected.gridZ+stepz;
            if(TryExit(selected,nx,nz,stepx,stepz)) {
                PuzzleBlock leaving=selected;
                pieces.Remove(leaving);
                CreateBreakEffect(leaving);
                Destroy(leaving.gameObject);
                selected=null; draggingPiece=false; return;
            }
            if(!CanOccupy(selected,nx,nz)) break;
            selected.gridX=nx; selected.gridZ=nz;
            selected.transform.position=new Vector3(nx+(selected.width-1)*.5f,.48f,nz+(selected.height-1)*.5f);
        }
    }

    void CreateBreakEffect(PuzzleBlock block) {
        var source=block.GetComponent<MeshRenderer>();
        if(source==null || source.sharedMaterial==null) return;
        Vector3 center=block.transform.position;
        Vector3 size=block.transform.localScale;
        int count=block.width*block.height>1?14:9;
        for(int i=0;i<count;i++) {
            GameObject shard=new GameObject("BlockBreakShard");
            shard.transform.position=center+new Vector3(Random.Range(-size.x*.38f,size.x*.38f),Random.Range(-.08f,.16f),Random.Range(-size.z*.38f,size.z*.38f));
            shard.transform.rotation=Random.rotation;
            shard.transform.localScale=new Vector3(Random.Range(.12f,.24f),Random.Range(.10f,.22f),Random.Range(.12f,.24f));
            shard.AddComponent<MeshFilter>().sharedMesh=source.GetComponent<MeshFilter>().sharedMesh;
            shard.AddComponent<MeshRenderer>().sharedMaterial=source.sharedMaterial;
            var body=shard.AddComponent<Rigidbody>();
            body.mass=.045f; body.drag=.35f; body.angularDrag=.25f;
            Vector3 outward=(shard.transform.position-center).normalized;
            body.velocity=outward*Random.Range(1.0f,2.4f)+Vector3.up*Random.Range(1.2f,2.8f);
            body.angularVelocity=Random.insideUnitSphere*9f;
            Destroy(shard,1.25f);
        }
    }

    bool CanOccupy(PuzzleBlock moving,int x,int z) {
        for(int dz=0;dz<moving.height;dz++) for(int dx=0;dx<moving.width;dx++) {
            Vector2Int c=new Vector2Int(x+dx,z+dz);
            if(!BoardCells.Contains(c)) return false;
            foreach(var p in pieces) if(p!=null && p!=moving)
                for(int oz=0;oz<p.height;oz++) for(int ox=0;ox<p.width;ox++)
                    if(p.gridX+ox==c.x && p.gridZ+oz==c.y) return false;
        }
        return true;
    }

    bool TryExit(PuzzleBlock p,int nx,int nz,int dx,int dz) {
        if(p.width==1 && p.height==1) {
            string key=dx<0?"W_-1_0":dx>0?"E_1_-1":dz>0?"N_0_2":"";
            if(key!="" && DoorColors.TryGetValue(key,out string color) && color==p.colorId) {
                bool atDoor=key[0]=='W'?p.gridX==-1&&p.gridZ==0:key[0]=='E'?p.gridX==1&&p.gridZ==-1:p.gridX==0&&p.gridZ==2;
                return atDoor;
            }
        }
        if(p.width==2 && p.height==1 && p.colorId=="Yellow" && dx>0 && p.gridX==0 && p.gridZ==-1) return true;
        if(p.width==2 && p.height==1 && p.colorId=="Red" && dx<0 && p.gridX==-1 && p.gridZ==0) return true;
        if(p.width==1 && p.height==2 && p.colorId=="Cyan" && dz>0 && p.gridX==0 && p.gridZ==1) return true;
        return false;
    }

    void EndPieceDrag() { selected=null; draggingPiece=false; }
    void CancelPieceDrag() { selected=null; draggingPiece=false; }
}
