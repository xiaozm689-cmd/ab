using System.Collections.Generic;
using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    const int Size = 6;
    const float Cell = 1f;
    readonly List<Piece> pieces = new List<Piece>();
    Camera cam;
    Piece selected;
    Vector3 dragOffset;
    Vector2 lastPointer;
    bool rotating;
    float cameraYaw = 35f;
    float cameraPitch = 48f;
    float cameraDistance = 11f;

    class Piece
    {
        public GameObject root;
        public int x, z, w, h;
        public Color color;
    }

    void Start()
    {
        Application.targetFrameRate = 60;
        BuildBoard();
        BuildPieces();
        SetupCamera();
        SetupLight();
    }

    void BuildBoard()
    {
        var floor = GameObject.CreatePrimitive(PrimitiveType.Cube);
        floor.name = "Board";
        floor.transform.position = new Vector3(2.5f, -0.18f, 2.5f);
        floor.transform.localScale = new Vector3(6.2f, 0.3f, 6.2f);
        Paint(floor, new Color(0.91f, 0.89f, 0.83f));
        for (int i = 0; i <= Size; i++)
        {
            MakeLine(new Vector3(i - .5f, .0f, 2.5f), new Vector3(.025f, .018f, 6f));
            MakeLine(new Vector3(2.5f, .0f, i - .5f), new Vector3(6f, .018f, .025f));
        }
        MakeGate("出口·红", new Vector3(2.5f, .04f, 6.12f), new Color(0.9f,.24f,.22f), new Vector3(1.25f,.12f,.18f));
        MakeGate("出口·绿", new Vector3(6.12f, .04f, 2.5f), new Color(.22f,.68f,.42f), new Vector3(.18f,.12f,1.25f));
        MakeGate("出口·黄", new Vector3(2.5f, .04f, -.12f), new Color(.94f,.7f,.18f), new Vector3(1.25f,.12f,.18f));
        MakeGate("出口·紫", new Vector3(-.12f, .04f, 2.5f), new Color(.55f,.39f,.8f), new Vector3(.18f,.12f,1.25f));
    }

    void MakeLine(Vector3 p, Vector3 s)
    {
        var o = GameObject.CreatePrimitive(PrimitiveType.Cube);
        o.transform.position = p; o.transform.localScale = s;
        Paint(o, new Color(.73f,.72f,.68f));
        Destroy(o.GetComponent<Collider>());
    }

    void MakeGate(string n, Vector3 p, Color c, Vector3 s)
    {
        var o = GameObject.CreatePrimitive(PrimitiveType.Cube);
        o.name=n; o.transform.position=p; o.transform.localScale=s; Paint(o,c);
    }

    void BuildPieces()
    {
        AddPiece(0,0,2,1,new Color(.91f,.31f,.28f));
        AddPiece(2,0,1,2,new Color(.25f,.68f,.43f));
        AddPiece(3,0,2,1,new Color(.94f,.69f,.2f));
        AddPiece(5,0,1,2,new Color(.48f,.42f,.8f));
        AddPiece(0,2,1,2,new Color(.25f,.68f,.43f));
        AddPiece(1,2,2,1,new Color(.94f,.69f,.2f));
        AddPiece(3,2,1,2,new Color(.48f,.42f,.8f));
        AddPiece(4,2,2,1,new Color(.91f,.31f,.28f));
        AddPiece(1,3,1,2,new Color(.48f,.42f,.8f));
        AddPiece(2,3,2,1,new Color(.91f,.31f,.28f));
        AddPiece(4,3,1,2,new Color(.25f,.68f,.43f));
        AddPiece(0,5,2,1,new Color(.94f,.69f,.2f));
        AddPiece(2,5,2,1,new Color(.48f,.42f,.8f));
    }

    void AddPiece(int x,int z,int w,int h,Color c)
    {
        var o=GameObject.CreatePrimitive(PrimitiveType.Cube);
        o.name="Piece";
        o.transform.localScale=new Vector3(w*.88f,.48f,h*.88f);
        o.transform.position=new Vector3(x+(w-1)*.5f,.28f,z+(h-1)*.5f);
        Paint(o,c);
        pieces.Add(new Piece{root=o,x=x,z=z,w=w,h=h,color=c});
    }

    void SetupCamera()
    {
        cam=Camera.main;
        if(cam==null) cam=FindObjectOfType<Camera>();
        if(cam==null)
        {
            var go=new GameObject("Main Camera");
            go.tag="MainCamera";
            cam=go.AddComponent<Camera>();
        }
        cam.fieldOfView=42; cam.nearClipPlane=.1f; cam.farClipPlane=100;
        cam.backgroundColor=new Color(.96f,.95f,.91f);
        cam.clearFlags=CameraClearFlags.SolidColor;
        UpdateCamera();
    }

    void SetupLight()
    {
        var go=new GameObject("Directional Light");
        go.transform.rotation=Quaternion.Euler(50,-30,0);
        var l=go.AddComponent<Light>(); l.type=LightType.Directional; l.intensity=1.25f;
    }

    void UpdateCamera()
    {
        if(!cam)return;
        float y=cameraYaw*Mathf.Deg2Rad, p=cameraPitch*Mathf.Deg2Rad;
        Vector3 target=new Vector3(2.5f,0,2.5f);
        Vector3 dir=new Vector3(Mathf.Sin(y)*Mathf.Cos(p),Mathf.Sin(p),Mathf.Cos(y)*Mathf.Cos(p));
        cam.transform.position=target-dir*cameraDistance;
        cam.transform.LookAt(target);
    }

    void Update()
    {
        if(Input.touchCount>0)
        {
            Touch t=Input.GetTouch(0);
            HandlePointer(t.position,t.phase==TouchPhase.Began,t.phase==TouchPhase.Moved,t.phase==TouchPhase.Ended||t.phase==TouchPhase.Canceled);
        }
        else
        {
            bool down=Input.GetMouseButtonDown(0), held=Input.GetMouseButton(0), up=Input.GetMouseButtonUp(0);
            HandlePointer(Input.mousePosition,down,held,up);
        }
    }

    void HandlePointer(Vector2 pos,bool down,bool held,bool up)
    {
        if(down)
        {
            lastPointer=pos;
            Ray ray=cam.ScreenPointToRay(pos);
            if(Physics.Raycast(ray,out RaycastHit hit))
            {
                selected=pieces.Find(p=>p.root==hit.collider.gameObject);
                rotating=selected==null;
                if(selected!=null)
                {
                    Vector3 planePoint=PointerOnBoard(pos);
                    dragOffset=selected.root.transform.position-planePoint;
                    selected.root.transform.localScale*=1.05f;
                }
            }
            else rotating=true;
        }
        if(held)
        {
            Vector2 delta=pos-lastPointer;
            if(rotating)
            {
                cameraYaw+=delta.x*.35f;
                cameraPitch=Mathf.Clamp(cameraPitch-delta.y*.25f,22,78);
                UpdateCamera();
            }
            else if(selected!=null) MoveSelected(PointerOnBoard(pos)+dragOffset);
            lastPointer=pos;
        }
        if(up)
        {
            if(selected!=null) selected.root.transform.localScale=new Vector3(selected.w*.88f,.48f,selected.h*.88f);
            selected=null; rotating=false;
        }
    }

    Vector3 PointerOnBoard(Vector2 pos)
    {
        Ray r=cam.ScreenPointToRay(pos);
        Plane plane=new Plane(Vector3.up,Vector3.zero);
        return plane.Raycast(r,out float d)?r.GetPoint(d):Vector3.zero;
    }

    void MoveSelected(Vector3 target)
    {
        int nx=Mathf.Clamp(Mathf.RoundToInt(target.x-(selected.w-1)*.5f),0,Size-selected.w);
        int nz=Mathf.Clamp(Mathf.RoundToInt(target.z-(selected.h-1)*.5f),0,Size-selected.h);
        if(CanPlace(selected,nx,nz))
        {
            selected.x=nx; selected.z=nz;
            selected.root.transform.position=new Vector3(nx+(selected.w-1)*.5f,.28f,nz+(selected.h-1)*.5f);
        }
    }

    bool CanPlace(Piece moving,int x,int z)
    {
        foreach(var p in pieces)
        {
            if(p==moving)continue;
            bool overlap=x<p.x+p.w&&x+moving.w>p.x&&z<p.z+p.h&&z+moving.h>p.z;
            if(overlap)return false;
        }
        return true;
    }

    void Paint(GameObject o,Color c)
    {
        var r=o.GetComponent<Renderer>();
        var m=new Material(Shader.Find("Standard"));
        m.color=c; m.SetFloat("_Glossiness",.22f); r.material=m;
    }
}
