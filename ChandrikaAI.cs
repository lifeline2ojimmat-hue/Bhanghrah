using UnityEngine;
using UnityEngine.AI;

[RequireComponent(typeof(NavMeshAgent))]
public class ChandrikaAI : MonoBehaviour
{
    public static ChandrikaAI Instance;
    public enum AIState { Patrol, InvestigateNoise, Chase, RepelledByChakra }
    public AIState currentState = AIState.Patrol;
    public Transform player;
    public PlayerController playerController;
    public Transform[] patrolWaypoints;
    public float patrolSpeed = 2.0f, chaseSpeed = 4.6f, sightRange = 16f, fieldOfView = 110f, catchDistance = 1.6f;
    public AudioSource ghungrooAudio, screamAudio;
    public AudioClip chaseScreamClip;
    public bool isChakraActive = false;
    public Vector3 chakraCenter;
    public float chakraRadius = 3.0f;
    private NavMeshAgent agent;
    private int currentWaypointIndex = 0;
    private float stateTimer = 0f;

    void Awake() => Instance = this;
    void Start() { agent = GetComponent<NavMeshAgent>(); GoToNextWaypoint(); }

    void Update()
    {
        if (player == null || playerController == null) return;
        if (ghungrooAudio != null)
        {
            float d = Vector3.Distance(transform.position, player.position);
            ghungrooAudio.volume = Mathf.Clamp01(1f - (d / 22f));
            ghungrooAudio.pitch = (currentState == AIState.Chase) ? 1.45f : 0.95f;
        }
        if (!playerController.IsHiding)
        {
            Vector3 dir = (player.position - transform.position).normalized;
            float dist = Vector3.Distance(transform.position, player.position);
            if (dist <= sightRange && Vector3.Angle(transform.forward, dir) <= fieldOfView * 0.5f &&
                Physics.Raycast(transform.position + Vector3.up, dir, out RaycastHit hit, sightRange) && hit.transform == player && currentState != AIState.Chase)
                TriggerChase(player.position);
        }
        if (isChakraActive && Vector3.Distance(transform.position, chakraCenter) <= chakraRadius + 0.5f)
        {
            currentState = AIState.RepelledByChakra;
            agent.isStopped = true;
            return;
        }
        agent.isStopped = false;
        switch (currentState)
        {
            case AIState.Patrol:
                agent.speed = patrolSpeed;
                if (!agent.pathPending && agent.remainingDistance < 0.8f) GoToNextWaypoint();
                break;
            case AIState.InvestigateNoise:
                agent.speed = patrolSpeed * 1.3f;
                if (!agent.pathPending && agent.remainingDistance < 1.0f && (stateTimer -= Time.deltaTime) <= 0f) currentState = AIState.Patrol;
                break;
            case AIState.Chase:
                agent.speed = chaseSpeed;
                if (playerController.IsHiding) { currentState = AIState.Patrol; return; }
                agent.SetDestination(player.position);
                if (Vector3.Distance(transform.position, player.position) <= catchDistance)
                    UnityEngine.SceneManagement.SceneManager.LoadScene(UnityEngine.SceneManagement.SceneManager.GetActiveScene().buildIndex);
                break;
        }
    }

    public void HearNoise(Vector3 noisePos, float noiseRadius)
    {
        if (currentState != AIState.Chase && Vector3.Distance(transform.position, noisePos) <= noiseRadius)
        {
            currentState = AIState.InvestigateNoise;
            stateTimer = 4.0f;
            agent.SetDestination(noisePos);
        }
    }

    public void TriggerChase(Vector3 targetPos)
    {
        currentState = AIState.Chase;
        agent.SetDestination(targetPos);
        if (screamAudio && chaseScreamClip && !screamAudio.isPlaying) screamAudio.PlayOneShot(chaseScreamClip);
    }

    void GoToNextWaypoint()
    {
        if (patrolWaypoints == null || patrolWaypoints.Length == 0) return;
        agent.SetDestination(patrolWaypoints[currentWaypointIndex].position);
        currentWaypointIndex = (currentWaypointIndex + 1) % patrolWaypoints.Length;
    }
}