using System.Collections;
using System.Collections.Generic;
using UnityEngine;

public class GameBootstrap : MonoBehaviour
{
    const float CellSize = 1.15f;
    const int Columns = 6, Rows = 8;
    const float BlockY = 0.68f;
    Camera cam;
    Vector3 cameraTarget = Vector3.zero;
    bool draggingCamera;
    Vector2 previousTouchCenter;
    float previousPinchDistance;
    bool cameraGestureInitialized;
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
        if (cam == null) return;

        if (Input.touchCount >= 2) {
            CancelPieceDrag();
            Touch a = Input.GetTouch(0);
            Touch b = Input.GetTouch(1);
            Vector2 center = (a.position + b.position) * 0.5f;
            float pinch = Vector2.Distance(a.position, b.position);
            if (cameraGestureInitialized) {
                ApplyTwoFingerCameraGesture(center - previousTouchCenter, pinch - previousPinchDistance);
            }
            previousTouchCenter = center;
            previousPinchDistance = pinch;
            cameraGestureInitialized = true;
            return;
        }
        cameraGestureInitialized = false;

        if (Input.touchCount == 1) {
            Touch t = Input.GetTouch(0);
            if (t.phase == TouchPhase.Began) BeginPieceDrag(t.position);
            else if (t.phase == TouchPhase.Moved) {
                if (draggingPiece) DragPiece(t.position);
                else if (draggingCamera) RotateCamera(t.deltaPosition);
            }
            else if (t.phase == TouchPhase.Ended || t.phase == TouchPhase.Canceled) EndPieceDrag();
            return;
        }

        if (Input.GetMouseButtonDown(0)) BeginPieceDrag(Input.mousePosition);
        if (Input.GetMouseButton(0)) {
            if (draggingPiece) DragPiece(Input.mousePosition);
            else if (draggingCamera) RotateCamera(new Vector2(Input.GetAxis("Mouse X"), Input.GetAxis("Mouse Y")) * 12f);
        }
        if (Input.GetMouseButtonUp(0)) EndPieceDrag();
    }

    void BeginPieceDrag(Vector2 screen) {
        if (cam == null) return;
        Ray ray = cam.ScreenPointToRay(screen);
        if (Physics.Raycast(ray, out RaycastHit hit, 100f)) {
            selected = hit.collider.GetComponent<PuzzleBlock>();
            if (selected != null) {
                draggingPiece = true;
                startGridX = selected.gridX; startGridZ = selected.gridZ;
                Plane plane = new Plane(Vector3.up, new Vector3(0, selected.transform.position.y, 0));
                if (plane.Raycast(ray, out float enter)) dragStartWorld = ray.GetPoint(enter);
                return;
            }
        }
        draggingCamera = true;
    }

    void RotateCamera(Vector2 delta) {
        if (cam == null) return;
        float sensitivity = 0.22f;
        cam.transform.RotateAround(cameraTarget, Vector3.up, delta.x * sensitivity);
        cam.transform.RotateAround(cameraTarget, cam.transform.right, -delta.y * sensitivity);
    }

    void ApplyTwoFingerCameraGesture(Vector2 panDelta, float pinchDelta) {
        if (cam == null) return;
        Vector3 right = cam.transform.right;
        Vector3 forward = Vector3.ProjectOnPlane(cam.transform.forward, Vector3.up).normalized;
        Vector3 movement = right * (-panDelta.x * 0.012f) +
                          forward * (-panDelta.y * 0.012f) +
                          Vector3.up * (pinchDelta * 0.018f);
        cam.transform.position += movement;
        cameraTarget += movement;
    }

    void DragPiece(Vector2 screen) {
        if (selected == null || cam == null) return;
        Ray ray = cam.ScreenPointToRay(screen);
        Plane plane = new Plane(Vector3.up, new Vector3(0, selected.transform.position.y, 0));
        if (!plane.Raycast(ray, out float enter)) return;
        Vector3 delta = ray.GetPoint(enter) - dragStartWorld;
        int dx = Mathf.RoundToInt(delta.x / CellSize);
        int dz = Mathf.RoundToInt(delta.z / CellSize);
        // Every piece may slide horizontally or vertically, regardless of its shape.
        // Choose the dominant drag axis so diagonal finger movement never causes diagonal motion.
        if (Mathf.Abs(delta.x) >= Mathf.Abs(delta.z)) dz = 0;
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
        if (p.colorId == "Red" && dx < 0 &&
            p.gridX == 0 && p.gridZ >= 2 && p.gridZ+p.height <= 4) return true;
        if (p.colorId == "Yellow" && dx > 0 &&
            p.gridX+p.width == Columns && p.gridZ >= 2 && p.gridZ+p.height <= 4) return true;
        if (p.colorId == "Blue" && dz > 0 &&
            p.gridZ+p.height == Rows && p.gridX >= 2 && p.gridX+p.width <= 4) return true;
        return false;
    }

    void ExitBlock(PuzzleBlock p, int dx, int dz) {
        pieces.Remove(p);
        Vector3 outward = new Vector3(dx, 0f, dz).normalized;
        if (doors.TryGetValue(p.colorId, out Transform door)) StartCoroutine(DoorCycle(door));
        SpawnBlockFragments(p, outward);
        Destroy(p.gameObject);
        selected = null; draggingPiece = false;
    }

    void SpawnBlockFragments(PuzzleBlock p, Vector3 outward) {
        var sourceRenderer = p.GetComponent<Renderer>();
        Material material = sourceRenderer != null ? sourceRenderer.sharedMaterial : null;
        Bounds bounds = sourceRenderer != null ? sourceRenderer.bounds :
            new Bounds(p.transform.position, new Vector3(p.width*CellSize, 0.46f, p.height*CellSize));
        // Split the exiting block into eight chunky pieces that burst away from the board.
        for (int y=0; y<2; y++) for (int z=0; z<2; z++) for (int x=0; x<2; x++) {
            var shard = GameObject.CreatePrimitive(PrimitiveType.Cube);
            shard.name = "BlockShard";
            shard.transform.position = bounds.center + new Vector3(
                (x-0.5f)*bounds.size.x*0.25f,
                (y-0.5f)*bounds.size.y*0.25f,
                (z-0.5f)*bounds.size.z*0.25f);
            shard.transform.localScale = new Vector3(bounds.size.x*0.47f, bounds.size.y*0.47f, bounds.size.z*0.47f);
            if (material != null) shard.GetComponent<Renderer>().sharedMaterial = material;
            var shardCollider = shard.GetComponent<Collider>();
            if (shardCollider != null) shardCollider.enabled = false;
            var body = shard.AddComponent<Rigidbody>();
            body.mass = 0.12f;
            body.useGravity = false;
            body.drag = 0.15f;
            body.angularDrag = 0.08f;
            Vector3 scatter = outward*4.8f + Vector3.up*Random.Range(2.2f,3.4f) +
                new Vector3(Random.Range(-0.45f,0.45f),0f,Random.Range(-0.45f,0.45f));
            body.AddForce(scatter, ForceMode.Impulse);
            body.AddTorque(Random.insideUnitSphere*3.2f, ForceMode.Impulse);
            Destroy(shard, 0.8f);
        }
    }

    IEnumerator DoorCycle(Transform door) {
        if (door == null) yield break;
        Vector3 fullScale = door.localScale;
        Vector3 fullPosition = door.position;
        float duration = 0.22f, elapsed = 0f;
        while (elapsed < duration && door != null) {
            elapsed += Time.deltaTime;
            float t = Mathf.Clamp01(elapsed/duration);
            float h = Mathf.Lerp(fullScale.y, 0.12f, t);
            door.localScale = new Vector3(fullScale.x, h, fullScale.z);
            door.position = new Vector3(fullPosition.x, 0.36f+h*0.5f, fullPosition.z);
            yield return null;
        }
        if (door == null) yield break;
        yield return new WaitForSeconds(0.55f);
        elapsed = 0f;
        while (elapsed < duration && door != null) {
            elapsed += Time.deltaTime;
            float t = Mathf.Clamp01(elapsed/duration);
            float h = Mathf.Lerp(0.12f, fullScale.y, t);
            door.localScale = new Vector3(fullScale.x, h, fullScale.z);
            door.position = new Vector3(fullPosition.x, 0.36f+h*0.5f, fullPosition.z);
            yield return null;
        }
        if (door != null) {
            door.localScale = fullScale;
            door.position = fullPosition;
        }
    }

    void EndPieceDrag() { selected = null; draggingPiece = false; draggingCamera = false; }
    void CancelPieceDrag() { selected = null; draggingPiece = false; draggingCamera = false; }

    void OnGUI() {
        if (cam == null) return;
        const float panelWidth = 270f;
        const float panelHeight = 36f;
        float width = Mathf.Min(panelWidth, Screen.width - 20f);
        var rect = new Rect(Screen.width - width - 12f, Screen.height - panelHeight - 12f, width, panelHeight);
        var style = new GUIStyle(GUI.skin.box) {
            fontSize = 14,
            alignment = TextAnchor.MiddleCenter,
            fontStyle = FontStyle.Bold
        };
        style.normal.textColor = Color.white;
        Vector3 p = cam.transform.position;
        GUI.Box(rect, $"CAM  X:{p.x:F2}  Y:{p.y:F2}  Z:{p.z:F2}", style);
    }
}
