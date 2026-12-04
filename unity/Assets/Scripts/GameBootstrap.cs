using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    const float CellSize = 1.15f;
    const int Columns = 6, Rows = 8;
    const float BlockY = 0.59f;
    Camera cam;
    bool draggingPiece;
    PuzzleBlock selected;
    Vector3 dragStartWorld;
    int startGridX, startGridZ;
    readonly List<PuzzleBlock> pieces = new List<PuzzleBlock>();
    readonly Dictionary<string, Transform> doors = new Dictionary<string, Transform>();

    void Start() {
        Application.targetFrameRate = 60;
        cam = Camera.main;
        if (cam == null) cam = FindObjectOfType<Camera>();
        pieces.AddRange(FindObjectsOfType<PuzzleBlock>());
        foreach (string id in new[] { "Red", "Blue", "Yellow" }) {
            var door = GameObject.Find("Door_" + id);
            if (door != null) doors[id] = door.transform;
        }
    }

    void Update() {
        if (Input.touchCount >= 2) { CancelPieceDrag(); return; }
        if (Input.touchCount == 1) {
            Touch t = Input.GetTouch(0);
            if (t.phase == TouchPhase.Began) BeginPieceDrag(t.position);
            else if (t.phase == TouchPhase.Moved && draggingPiece) DragPiece(t.position);
            else if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled) EndPieceDrag();
            return;
        }
        if (Input.GetMouseButtonDown(0)) BeginPieceDrag(Input.mousePosition);
        if (Input.GetMouseButton(0) && draggingPiece) DragPiece(Input.mousePosition);
        if (Input.GetMouseButtonUp(0)) EndPieceDrag();
    }

    void BeginPieceDrag(Vector2 screen) {
        if (cam == null) return;
        Ray ray = cam.ScreenPointToRay(screen);
        if (Physics.Raycast(ray, out RaycastHit hit, 100f)) {
            selected = hit.collider.GetComponent<PuzzleBlock>();
            if (selected == null) return;
            draggingPiece = true;
            startGridX = selected.gridX; startGridZ = selected.gridZ;
            Plane plane = new Plane(Vector3.up, new Vector3(0, selected.transform.position.y, 0));
            if (plane.Raycast(ray, out float enter)) dragStartWorld = ray.GetPoint(enter);
        }
    }

    void DragPiece(Vector2 screen) {
        if (selected == null || cam == null) return;
        Ray ray = cam.ScreenPointToRay(screen);
        Plane plane = new Plane(Vector3.up, new Vector3(0, selected.transform.position.y, 0));
        if (!plane.Raycast(ray, out float enter)) return;
        Vector3 delta = ray.GetPoint(enter) - dragStartWorld;
        int dx = Mathf.RoundToInt(delta.x / CellSize);
        int dz = Mathf.RoundToInt(delta.z / CellSize);
        if (selected.width > 1) dz = 0;
        else if (selected.height > 1) dx = 0;
        else if (Mathf.Abs(delta.x) >= Mathf.Abs(delta.z)) dz = 0;
        else dx = 0;
        MoveBySteps(dx, dz);
    }

    void MoveBySteps(int dx, int dz) {
        if (selected == null) return;
        int targetX = startGridX + dx, targetZ = startGridZ + dz;
        int count = Mathf.Max(Mathf.Abs(targetX-selected.gridX), Mathf.Abs(targetZ-selected.gridZ));
        int stepX = targetX == selected.gridX ? 0 : (targetX > selected.gridX ? 1 : -1);
        int stepZ = targetZ == selected.gridZ ? 0 : (targetZ > selected.gridZ ? 1 : -1);
        for (int i=0; i<count; i++) {
            int nx = selected.gridX + stepX, nz = selected.gridZ + stepZ;
            if (WouldLeaveBoard(selected, nx, nz)) {
                if (TryExit(selected, nx, nz, stepX, stepZ)) ExitBlock(selected, stepX, stepZ);
                break;
            }
            if (!CanOccupy(selected, nx, nz)) break;
            selected.gridX = nx; selected.gridZ = nz;
            UpdateBlockPosition(selected);
        }
    }

    void UpdateBlockPosition(PuzzleBlock p) {
        p.transform.position = new Vector3((p.gridX+(p.width-1)*0.5f-2.5f)*CellSize,
            BlockY, (p.gridZ+(p.height-1)*0.5f-3.5f)*CellSize);
    }

    bool WouldLeaveBoard(PuzzleBlock p, int x, int z) {
        return x < 0 || z < 0 || x+p.width > Columns || z+p.height > Rows;
    }

    bool CanOccupy(PuzzleBlock moving, int x, int z) {
        for (int dz=0; dz<moving.height; dz++) for (int dx=0; dx<moving.width; dx++) {
            int cx=x+dx, cz=z+dz;
            if (cx<0 || cz<0 || cx>=Columns || cz>=Rows) return false;
            foreach (var p in pieces) if (p!=null && p!=moving)
                for (int oz=0; oz<p.height; oz++) for (int ox=0; ox<p.width; ox++)
                    if (p.gridX+ox==cx && p.gridZ+oz==cz) return false;
        }
        return true;
    }

    bool TryExit(PuzzleBlock p, int nx, int nz, int dx, int dz) {
        if (p.colorId == "Red" && dx < 0 && p.width == 1 &&
            p.gridX == 0 && p.gridZ >= 2 && p.gridZ+p.height <= 4) return true;
        if (p.colorId == "Yellow" && dx > 0 && p.width == 1 &&
            p.gridX+p.width == Columns && p.gridZ >= 2 && p.gridZ+p.height <= 4) return true;
        if (p.colorId == "Blue" && dz > 0 && p.height == 1 &&
            p.gridZ+p.height == Rows && p.gridX >= 2 && p.gridX+p.width <= 4) return true;
        return false;
    }

    void ExitBlock(PuzzleBlock p, int dx, int dz) {
        pieces.Remove(p);
        if (doors.TryGetValue(p.colorId, out Transform door)) StartCoroutine(ShrinkDoor(door));
        var col = p.GetComponent<Collider>();
        if (col != null) col.enabled = false;
        p.transform.SetParent(null);
        var body = p.gameObject.AddComponent<Rigidbody>();
        body.mass = Mathf.Max(0.4f, p.width*p.height*0.35f);
        body.drag = 0.12f;
        body.angularDrag = 0.18f;
        Vector3 outward = new Vector3(dx, 0f, dz).normalized;
        body.velocity = outward*2.2f + Vector3.down*0.15f + Vector3.up*0.25f;
        body.angularVelocity = Random.insideUnitSphere*2.2f;
        Destroy(p.gameObject, 2.0f);
        selected = null; draggingPiece = false;
    }

    IEnumerator ShrinkDoor(Transform door) {
        if (door == null) yield break;
        Vector3 startScale = door.localScale;
        Vector3 startPos = door.position;
        float duration = 0.24f, elapsed = 0f;
        while (elapsed < duration && door != null) {
            elapsed += Time.deltaTime;
            float t = Mathf.Clamp01(elapsed/duration);
            float h = Mathf.Lerp(startScale.y, 0.12f, t);
            door.localScale = new Vector3(startScale.x, h, startScale.z);
            door.position = new Vector3(startPos.x, 0.36f+h*0.5f, startPos.z);
            yield return null;
        }
    }

    void EndPieceDrag() { selected = null; draggingPiece = false; }
    void CancelPieceDrag() { selected = null; draggingPiece = false; }
}
