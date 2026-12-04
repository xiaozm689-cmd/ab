using System.Collections.Generic;
using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    Camera cam;
    Vector2 lastPointer, lastPanCenter;
    float lastPinchDistance;
    bool wasPanning, draggingPiece;
    PuzzleBlock selected;
    Vector3 dragStartWorld;
    int startGridX, startGridZ;
    Vector3 cameraTarget = Vector3.zero;
    float cameraYaw = 35f, cameraPitch = 45f, cameraDistance = 11f;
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
        cam=Camera.main;
        if(cam==null) cam=FindObjectOfType<Camera>();
        if(cam==null) { var go=new GameObject("Main Camera"); go.tag="MainCamera"; cam=go.AddComponent<Camera>(); }
        cam.enabled=true; cam.clearFlags=CameraClearFlags.SolidColor; cam.backgroundColor=new Color(.96f,.95f,.91f,1);
        cam.fieldOfView=42f; cam.nearClipPlane=.1f; cam.farClipPlane=100f;
        pieces.AddRange(FindObjectsOfType<PuzzleBlock>());
        cameraYaw=35f; cameraPitch=45f; FrameBoard();
    }
    void Update() {
        if(Input.touchCount>=2) {
            Touch a=Input.GetTouch(0), b=Input.GetTouch(1);
            Vector2 center=(a.position+b.position)*.5f;
            if(!wasPanning||a.phase==TouchPhase.Began||b.phase==TouchPhase.Began) {
                lastPanCenter=center; lastPinchDistance=Vector2.Distance(a.position,b.position); wasPanning=true;
            } else {
                PanCamera(center-lastPanCenter);
                float pinch=Vector2.Distance(a.position,b.position)-lastPinchDistance;
                cameraTarget.y=Mathf.Clamp(cameraTarget.y+pinch*.025f,-8,30); UpdateCamera();
                lastPanCenter=center; lastPinchDistance=Vector2.Distance(a.position,b.position);
            }
            CancelPieceDrag(); return;
        }
        wasPanning=false;
        if(Input.touchCount==1) {
            Touch t=Input.GetTouch(0);
            if(t.phase==TouchPhase.Began) BeginPieceDrag(t.position);
            else if(t.phase==TouchPhase.Moved && draggingPiece) DragPiece(t.position);
            else if(t.phase==TouchPhase.Ended || t.phase==TouchPhase.Canceled) EndPieceDrag();
            else if(t.phase==TouchPhase.Moved && !draggingPiece) RotateCamera(t.position);
            return;
        }
        if(Input.GetMouseButtonDown(0)) BeginPieceDrag(Input.mousePosition);
        if(Input.GetMouseButton(0) && draggingPiece) DragPiece(Input.mousePosition);
        if(Input.GetMouseButtonUp(0)) EndPieceDrag();
        float scroll=Input.mouseScrollDelta.y;
        if(Mathf.Abs(scroll)>.001f) { cameraDistance=Mathf.Clamp(cameraDistance-scroll*.8f,3,30); UpdateCamera(); }
    }
    void BeginPieceDrag(Vector2 screen) {
        lastPointer=screen;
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
        if(selected==null) return;
        Ray ray=cam.ScreenPointToRay(screen);
        Plane plane=new Plane(Vector3.up,new Vector3(0,selected.transform.position.y,0));
        if(!plane.Raycast(ray,out float enter)) return;
        Vector3 point=ray.GetPoint(enter), delta=point-dragStartWorld;
        int dx=Mathf.RoundToInt(delta.x);
        int dz=Mathf.RoundToInt(delta.z);
        // Keep the original axis for dominoes; 1x1 pieces may move in either direction.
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
            if(TryExit(selected,nx,nz,stepx,stepz)) { pieces.Remove(selected); Destroy(selected.gameObject); selected=null; draggingPiece=false; return; }
            if(!CanOccupy(selected,nx,nz)) break;
            selected.gridX=nx; selected.gridZ=nz;
            selected.transform.position=new Vector3(nx+(selected.width-1)*.5f,.48f,nz+(selected.height-1)*.5f);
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
        // Matching-color single blocks and dominoes leave only through their matching gate.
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
    void RotateCamera(Vector2 screen) {
        Vector2 delta=screen-lastPointer; cameraYaw+=delta.x*.35f;
        cameraPitch=Mathf.Clamp(cameraPitch-delta.y*.25f,15,80); UpdateCamera(); lastPointer=screen;
    }
    void PanCamera(Vector2 delta) {
        Vector3 right=cam.transform.right; right.y=0; right.Normalize();
        Vector3 forward=cam.transform.forward; forward.y=0; forward.Normalize();
        cameraTarget+=(-right*delta.x-forward*delta.y)*(cameraDistance*.0015f); UpdateCamera();
    }
    void FrameBoard() {
        float aspect=Mathf.Max(.35f,(float)Screen.width/Mathf.Max(1,Screen.height));
        float halfV=cam.fieldOfView*.5f*Mathf.Deg2Rad, halfH=Mathf.Atan(Mathf.Tan(halfV)*aspect);
        float yaw=cameraYaw*Mathf.Deg2Rad,pitch=cameraPitch*Mathf.Deg2Rad;
        float w=3.5f,d=5.5f;
        float sw=Mathf.Abs(Mathf.Cos(yaw))*w+Mathf.Abs(Mathf.Sin(yaw))*d;
        float sh=Mathf.Sin(pitch)*(Mathf.Abs(Mathf.Sin(yaw))*w+Mathf.Abs(Mathf.Cos(yaw))*d)+Mathf.Cos(pitch)*.9f;
        cameraDistance=Mathf.Clamp(Mathf.Max(sw/(2*Mathf.Tan(halfH)),sh/(2*Mathf.Tan(halfV)))*1.18f,6,32);
        UpdateCamera();
    }
    void UpdateCamera() {
        float yaw=cameraYaw*Mathf.Deg2Rad,pitch=cameraPitch*Mathf.Deg2Rad;
        Vector3 dir=new Vector3(Mathf.Sin(yaw)*Mathf.Cos(pitch),Mathf.Sin(pitch),Mathf.Cos(yaw)*Mathf.Cos(pitch));
        cam.transform.position=cameraTarget+dir*cameraDistance; cam.transform.LookAt(cameraTarget);
    }
}