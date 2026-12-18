-- Disposable local database only; do not deploy or splice into a production migration.
BEGIN;
CREATE SCHEMA long_cursor_prototype;
REVOKE ALL ON SCHEMA long_cursor_prototype FROM PUBLIC;

CREATE TABLE long_cursor_prototype.paper (
 id bigint PRIMARY KEY,
 form_size smallint NOT NULL CHECK(form_size IN (20,50))
);
CREATE TABLE long_cursor_prototype.item (
 paper bigint REFERENCES long_cursor_prototype.paper NOT NULL,
 idx smallint CHECK(idx>=0) NOT NULL,
 prompt text NOT NULL,
 private_key text,
 PRIMARY KEY(paper,idx)
);
CREATE TABLE long_cursor_prototype.attempt (
 id bigint PRIMARY KEY,
 learner bigint NOT NULL,
 paper bigint REFERENCES long_cursor_prototype.paper NOT NULL,
 next_idx smallint NOT NULL DEFAULT 0,
 submitted boolean NOT NULL DEFAULT false,
 answers jsonb NOT NULL DEFAULT '{}'
);

-- This private primitive expects an already-resolved learner identity; it is NOT an auth endpoint.
CREATE FUNCTION long_cursor_prototype.step(learner_id bigint, attempt_id bigint, op text, requested int, response jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SET search_path='' AS $$
DECLARE
 a long_cursor_prototype.attempt;
 n int; question text;
BEGIN
 SELECT x.* INTO a FROM long_cursor_prototype.attempt x WHERE x.id=attempt_id AND x.learner=learner_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Attempt unavailable' USING ERRCODE='42501'; END IF;
 SELECT p.form_size INTO STRICT n FROM long_cursor_prototype.paper p WHERE p.id=a.paper;
 IF op='status' THEN RETURN jsonb_build_object('next',a.next_idx,'count',n,'submitted',a.submitted); END IF;
 IF op='submit' THEN
   IF a.next_idx<>n THEN RAISE EXCEPTION 'Responses incomplete' USING ERRCODE='55000'; END IF;
   UPDATE long_cursor_prototype.attempt SET submitted=true WHERE id=a.id;
   RETURN jsonb_build_object('submitted',true);
 END IF;
 IF a.submitted OR requested IS NULL OR requested<0 OR requested>=n THEN
   RAISE EXCEPTION 'Item unavailable' USING ERRCODE='55000';
 END IF;
 IF requested<>a.next_idx THEN
   IF op='commit' AND requested=a.next_idx-1 AND response IS NOT NULL AND (a.answers->requested::text)=response THEN
     RETURN jsonb_build_object('next',a.next_idx);
   END IF;
   RAISE EXCEPTION 'Only the current item is available' USING ERRCODE='55000';
 END IF;
 SELECT i.prompt INTO STRICT question FROM long_cursor_prototype.item i WHERE i.paper=a.paper AND i.idx=requested;
 IF op='read' THEN RETURN jsonb_build_object('index',requested,'prompt',question); END IF;
 -- A future caller must validate choice or confirmed private-asset references before commit.
 IF op IS DISTINCT FROM 'commit' OR coalesce(jsonb_typeof(response),'') NOT IN ('number','object') THEN
   RAISE EXCEPTION 'Invalid response' USING ERRCODE='22023';
 END IF;
 UPDATE long_cursor_prototype.attempt SET next_idx=requested+1,
 answers=answers||jsonb_build_object(requested::text,response) WHERE id=a.id;
 RETURN jsonb_build_object('next',requested+1);
END $$;
REVOKE ALL ON ALL TABLES IN SCHEMA long_cursor_prototype FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA long_cursor_prototype FROM PUBLIC;

-- Transactional regression, only synthetic data.
DO $$
DECLARE n int; i int; r jsonb; answer jsonb; points int; oral int;
BEGIN
 FOREACH n IN ARRAY ARRAY[20,50] LOOP
  INSERT INTO long_cursor_prototype.paper VALUES(n,n);
  INSERT INTO long_cursor_prototype.item SELECT n,s,'Synthetic question '||s,'PRIVATE' FROM generate_series(0,n-1) s;
  INSERT INTO long_cursor_prototype.attempt(id,learner,paper) VALUES(n,100,n);
  points:=CASE WHEN n=20 THEN 18 ELSE 46 END;
  oral:=n-points;
  BEGIN PERFORM long_cursor_prototype.step(101,n,'status',NULL); RAISE EXCEPTION 'Wrong learner was accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  BEGIN PERFORM long_cursor_prototype.step(100,n,'submit',NULL); RAISE EXCEPTION 'Early submit was accepted'; EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL; END;
  FOR i IN 0..n-1 LOOP
   IF i<n-1 THEN BEGIN PERFORM long_cursor_prototype.step(100,n,'read',i+1); RAISE EXCEPTION 'Skipped item exposed'; EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL; END; END IF;
   r:=long_cursor_prototype.step(100,n,'read',i);
   IF (r->>'index')::int<>i OR r?'private_key' OR r::text LIKE '%PRIVATE%' THEN RAISE EXCEPTION 'Wrong or excessive item projection'; END IF;
   answer:=CASE WHEN i<points THEN '1'::jsonb ELSE jsonb_build_object('syntheticRecording',i) END;
   IF long_cursor_prototype.step(100,n,'commit',i,answer)->>'next' IS DISTINCT FROM (i+1)::text THEN RAISE EXCEPTION 'Commit did not advance'; END IF;
   IF long_cursor_prototype.step(100,n,'commit',i,answer)->>'next' IS DISTINCT FROM (i+1)::text THEN RAISE EXCEPTION 'Identical retry changed cursor'; END IF;
   BEGIN PERFORM long_cursor_prototype.step(100,n,'commit',i,'2'::jsonb); RAISE EXCEPTION 'Changed replay accepted'; EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL; END;
   BEGIN PERFORM long_cursor_prototype.step(100,n,'read',i); RAISE EXCEPTION 'Committed item accessible'; EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL; END;
  END LOOP;
  IF long_cursor_prototype.step(100,n,'submit',NULL)->>'submitted' IS DISTINCT FROM 'true' THEN RAISE EXCEPTION 'Submit failed'; END IF;
  IF (SELECT count(*) FROM long_cursor_prototype.attempt a CROSS JOIN LATERAL jsonb_each(a.answers) z WHERE a.id=n AND jsonb_typeof(z.value)='object')<>oral THEN
    RAISE EXCEPTION 'Recording references not preserved';
  END IF;
  RAISE NOTICE 'PASS %: isolation, current item only, hidden private keys, identical replay, complete submission',n;
 END LOOP;
END $$;
ROLLBACK;
